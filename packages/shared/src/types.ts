export type LanguageCode = 'en' | 'hi' | 'gu' | 'mr' | 'bn' | 'ta' | 'te' | 'kn' | 'ml';

export type PaymentMethod = 'cash' | 'upi' | 'udhaar' | 'card' | 'other';

export type MemberRole = 'owner' | 'manager' | 'cashier' | 'staff';

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  preferred_language: LanguageCode;
  created_at: string;
  updated_at: string;
}

export interface Shop {
  id: string;
  name: string;
  owner_id: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  phone: string | null;
  gstin: string | null;
  upi_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShopMember {
  id: string;
  shop_id: string;
  user_id: string;
  role: MemberRole;
  is_active: boolean;
  created_at: string;
}

export interface ProductCategory {
  id: string;
  shop_id: string;
  name: string;
  color_token: string;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  category_id: string | null;
  name: string;
  sku: string | null;
  barcode: string | null;
  unit: string;
  purchase_price: number;
  selling_price: number;
  stock_quantity: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: string;
  shop_id: string;
  product_id: string;
  movement_type: 'purchase' | 'sale' | 'adjustment' | 'return';
  quantity_delta: number;
  stock_after: number;
  reference_id: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Customer {
  id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  credit_balance: number;
  total_purchases: number;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  shop_id: string;
  invoice_number: string;
  customer_id: string | null;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: 'paid' | 'credit' | 'partial';
  idempotency_key: string;
  created_by: string | null;
  created_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  purchase_price_snapshot: number;
  line_total: number;
}

export interface CustomerLedgerEntry {
  id: string;
  shop_id: string;
  customer_id: string;
  entry_type: 'credit_sale' | 'payment_received' | 'opening_balance' | 'adjustment';
  amount: number;
  balance_after: number;
  payment_method: PaymentMethod | null;
  reference_sale_id: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  shop_id: string;
  category_id: string | null;
  title: string;
  amount: number;
  payment_method: PaymentMethod;
  expense_date: string;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ShopSettings {
  shop_id: string;
  default_language: LanguageCode;
  currency_symbol: string;
  tax_enabled: boolean;
  default_tax_rate: number;
  low_stock_alerts_enabled: boolean;
  udhaar_reminders_enabled: boolean;
  theme: 'light';
  updated_at: string;
}
