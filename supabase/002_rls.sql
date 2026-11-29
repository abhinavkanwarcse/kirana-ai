-- Kirana AI — 002_rls.sql
-- Row Level Security (RLS) policies ensuring strict shop-level data isolation

-- Helper function: checks if the current authenticated user is an active member of p_shop_id
CREATE OR REPLACE FUNCTION public.is_shop_member(p_shop_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.shop_members sm
    WHERE sm.shop_id = p_shop_id
      AND sm.user_id = auth.uid()
      AND sm.is_active = TRUE
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view and update their own profile
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Shops: members can view; owner can update
CREATE POLICY "shops_select_member" ON public.shops
  FOR SELECT USING (public.is_shop_member(id) OR owner_id = auth.uid());
CREATE POLICY "shops_insert_owner" ON public.shops
  FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "shops_update_owner" ON public.shops
  FOR UPDATE USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

-- Shop Members: members can view teammates; owners can manage
CREATE POLICY "shop_members_select_member" ON public.shop_members
  FOR SELECT USING (public.is_shop_member(shop_id) OR user_id = auth.uid());
CREATE POLICY "shop_members_manage_owner" ON public.shop_members
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.owner_id = auth.uid())
  );

-- Shop-scoped tables: accessible only to active members of that shop
CREATE POLICY "shop_settings_member" ON public.shop_settings
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));

CREATE POLICY "product_categories_member" ON public.product_categories
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));

CREATE POLICY "products_member" ON public.products
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));

CREATE POLICY "inventory_movements_member" ON public.inventory_movements
  FOR SELECT USING (public.is_shop_member(shop_id));

CREATE POLICY "customers_member" ON public.customers
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));

CREATE POLICY "sales_member" ON public.sales
  FOR SELECT USING (public.is_shop_member(shop_id));

CREATE POLICY "sale_items_member" ON public.sale_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.sales s WHERE s.id = sale_id AND public.is_shop_member(s.shop_id))
  );

CREATE POLICY "payments_member" ON public.payments
  FOR SELECT USING (public.is_shop_member(shop_id));

CREATE POLICY "customer_ledger_member" ON public.customer_ledger
  FOR SELECT USING (public.is_shop_member(shop_id));

CREATE POLICY "expense_categories_member" ON public.expense_categories
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));

CREATE POLICY "expenses_member" ON public.expenses
  FOR ALL USING (public.is_shop_member(shop_id)) WITH CHECK (public.is_shop_member(shop_id));
