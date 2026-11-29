-- Kirana AI — 003_functions.sql
-- Atomic server-side RPC functions & auth profile trigger

-- Auto-create profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Atomically create a shop + owner membership + default settings & categories
CREATE OR REPLACE FUNCTION public.create_shop_with_owner(
  p_name TEXT,
  p_city TEXT,
  p_address TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_upi_id TEXT DEFAULT NULL,
  p_default_language TEXT DEFAULT 'en'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_shop_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.shops (name, owner_id, city, address, phone, upi_id)
  VALUES (p_name, v_user_id, p_city, p_address, p_phone, p_upi_id)
  RETURNING id INTO v_shop_id;

  INSERT INTO public.shop_members (shop_id, user_id, role, is_active)
  VALUES (v_shop_id, v_user_id, 'owner', TRUE);

  INSERT INTO public.shop_settings (shop_id, default_language)
  VALUES (v_shop_id, p_default_language);

  INSERT INTO public.product_categories (shop_id, name, color_token) VALUES
    (v_shop_id, 'Atta & Grains', 'saffron'),
    (v_shop_id, 'Oil & Ghee', 'warning'),
    (v_shop_id, 'Dairy', 'royal-blue'),
    (v_shop_id, 'Tea & Snacks', 'violet'),
    (v_shop_id, 'Household', 'teal');

  INSERT INTO public.expense_categories (shop_id, name) VALUES
    (v_shop_id, 'Supplier Stock'),
    (v_shop_id, 'Rent & Electricity'),
    (v_shop_id, 'Staff Salary'),
    (v_shop_id, 'Transport & Delivery'),
    (v_shop_id, 'Other');

  RETURN v_shop_id;
END;
$$;

-- Atomically adjust product stock and log inventory movement
CREATE OR REPLACE FUNCTION public.adjust_product_stock(
  p_shop_id UUID,
  p_product_id UUID,
  p_quantity_delta NUMERIC,
  p_movement_type TEXT DEFAULT 'adjustment',
  p_note TEXT DEFAULT NULL
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_stock NUMERIC(12,3);
BEGIN
  IF NOT public.is_shop_member(p_shop_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  UPDATE public.products
  SET stock_quantity = stock_quantity + p_quantity_delta,
      updated_at = NOW()
  WHERE id = p_product_id AND shop_id = p_shop_id
  RETURNING stock_quantity INTO v_new_stock;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: cannot go below zero';
  END IF;

  INSERT INTO public.inventory_movements (
    shop_id, product_id, movement_type, quantity_delta, stock_after, note, created_by
  ) VALUES (
    p_shop_id, p_product_id, p_movement_type, p_quantity_delta, v_new_stock, p_note, auth.uid()
  );

  RETURN v_new_stock;
END;
$$;

-- Atomically complete a POS sale (idempotent, server-calculated totals, stock & udhaar updates)
CREATE OR REPLACE FUNCTION public.complete_sale(
  p_shop_id UUID,
  p_customer_id UUID,
  p_payment_method TEXT,
  p_discount_amount NUMERIC DEFAULT 0,
  p_tax_amount NUMERIC DEFAULT 0,
  p_idempotency_key TEXT DEFAULT '',
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_sale_id UUID;
  v_sale_id UUID;
  v_invoice_number TEXT;
  v_subtotal NUMERIC(12,2) := 0;
  v_total NUMERIC(12,2) := 0;
  v_item JSONB;
  v_prod RECORD;
  v_qty NUMERIC(12,3);
  v_line_total NUMERIC(12,2);
  v_new_stock NUMERIC(12,3);
  v_new_balance NUMERIC(12,2);
  v_count INTEGER;
BEGIN
  IF NOT public.is_shop_member(p_shop_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Idempotency check to prevent duplicate bills
  SELECT id INTO v_existing_sale_id
  FROM public.sales
  WHERE shop_id = p_shop_id AND idempotency_key = p_idempotency_key;

  IF v_existing_sale_id IS NOT NULL THEN
    RETURN jsonb_build_object('sale_id', v_existing_sale_id, 'duplicate', TRUE);
  END IF;

  IF jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  IF p_payment_method = 'udhaar' AND p_customer_id IS NULL THEN
    RAISE EXCEPTION 'Customer is required for Udhaar sales';
  END IF;

  -- Calculate subtotal from authoritative DB prices
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::NUMERIC(12,3);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be positive';
    END IF;

    SELECT id, name, selling_price, purchase_price, stock_quantity
    INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID AND shop_id = p_shop_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found in shop';
    END IF;

    IF v_prod.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for %', v_prod.name;
    END IF;

    v_line_total := ROUND(v_prod.selling_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  v_total := GREATEST(0, v_subtotal - COALESCE(p_discount_amount, 0) + COALESCE(p_tax_amount, 0));

  SELECT COUNT(*) + 1001 INTO v_count FROM public.sales WHERE shop_id = p_shop_id;
  v_invoice_number := 'INV-' || v_count::TEXT;

  INSERT INTO public.sales (
    shop_id, invoice_number, customer_id, subtotal, discount_amount, tax_amount,
    total_amount, payment_method, payment_status, idempotency_key, created_by
  ) VALUES (
    p_shop_id, v_invoice_number, p_customer_id, v_subtotal, COALESCE(p_discount_amount, 0),
    COALESCE(p_tax_amount, 0), v_total, p_payment_method,
    CASE WHEN p_payment_method = 'udhaar' THEN 'credit' ELSE 'paid' END,
    p_idempotency_key, auth.uid()
  )
  RETURNING id INTO v_sale_id;

  -- Insert sale_items with price snapshots & decrement stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::NUMERIC(12,3);
    SELECT id, name, selling_price, purchase_price, stock_quantity
    INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID AND shop_id = p_shop_id;

    v_line_total := ROUND(v_prod.selling_price * v_qty, 2);
    v_new_stock := v_prod.stock_quantity - v_qty;

    INSERT INTO public.sale_items (
      sale_id, product_id, product_name, quantity, unit_price, purchase_price_snapshot, line_total
    ) VALUES (
      v_sale_id, v_prod.id, v_prod.name, v_qty, v_prod.selling_price, v_prod.purchase_price, v_line_total
    );

    UPDATE public.products
    SET stock_quantity = v_new_stock, updated_at = NOW()
    WHERE id = v_prod.id;

    INSERT INTO public.inventory_movements (
      shop_id, product_id, movement_type, quantity_delta, stock_after, reference_id, note, created_by
    ) VALUES (
      p_shop_id, v_prod.id, 'sale', -v_qty, v_new_stock, v_sale_id, 'POS ' || v_invoice_number, auth.uid()
    );
  END LOOP;

  -- Payment or Udhaar ledger entry
  IF p_payment_method = 'udhaar' THEN
    UPDATE public.customers
    SET credit_balance = credit_balance + v_total,
        total_purchases = total_purchases + v_total,
        updated_at = NOW()
    WHERE id = p_customer_id AND shop_id = p_shop_id
    RETURNING credit_balance INTO v_new_balance;

    INSERT INTO public.customer_ledger (
      shop_id, customer_id, entry_type, amount, balance_after, payment_method, reference_sale_id, note, created_by
    ) VALUES (
      p_shop_id, p_customer_id, 'credit_sale', v_total, v_new_balance, 'udhaar', v_sale_id, 'Bill ' || v_invoice_number, auth.uid()
    );
  ELSE
    INSERT INTO public.payments (
      shop_id, sale_id, customer_id, amount, payment_method, payment_type, note, created_by
    ) VALUES (
      p_shop_id, v_sale_id, p_customer_id, v_total, p_payment_method, 'sale_payment', 'Bill ' || v_invoice_number, auth.uid()
    );

    IF p_customer_id IS NOT NULL THEN
      UPDATE public.customers
      SET total_purchases = total_purchases + v_total,
          updated_at = NOW()
      WHERE id = p_customer_id AND shop_id = p_shop_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'sale_id', v_sale_id,
    'invoice_number', v_invoice_number,
    'total_amount', v_total,
    'duplicate', FALSE
  );
END;
$$;

-- Atomically record an Udhaar repayment (append-only ledger)
CREATE OR REPLACE FUNCTION public.record_udhaar_payment(
  p_shop_id UUID,
  p_customer_id UUID,
  p_amount NUMERIC,
  p_payment_method TEXT DEFAULT 'cash',
  p_note TEXT DEFAULT NULL
)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance NUMERIC(12,2);
BEGIN
  IF NOT public.is_shop_member(p_shop_id) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be positive';
  END IF;

  UPDATE public.customers
  SET credit_balance = GREATEST(0, credit_balance - p_amount),
      updated_at = NOW()
  WHERE id = p_customer_id AND shop_id = p_shop_id
  RETURNING credit_balance INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found';
  END IF;

  INSERT INTO public.payments (
    shop_id, customer_id, amount, payment_method, payment_type, note, created_by
  ) VALUES (
    p_shop_id, p_customer_id, p_amount, p_payment_method, 'udhaar_repayment', p_note, auth.uid()
  );

  INSERT INTO public.customer_ledger (
    shop_id, customer_id, entry_type, amount, balance_after, payment_method, note, created_by
  ) VALUES (
    p_shop_id, p_customer_id, 'payment_received', p_amount, v_new_balance, p_payment_method, p_note, auth.uid()
  );

  RETURN v_new_balance;
END;
$$;
