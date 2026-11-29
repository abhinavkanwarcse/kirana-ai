import { z } from 'zod';

export const languageCodeSchema = z.enum(['en', 'hi', 'gu', 'mr', 'bn', 'ta', 'te', 'kn', 'ml']);

export const AI_MODEL_OPTIONS = [
  { id: 'auto', label: 'Auto (Smart Fallback)' },
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  { id: 'gemini-3.7-flash', label: 'Gemini 3.7 Flash' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite' },
  { id: 'gemini-flash-latest', label: 'Gemini Flash Latest' },
] as const;

export type AIModelId = (typeof AI_MODEL_OPTIONS)[number]['id'];

export const paymentMethodSchema = z.enum(['cash', 'upi', 'udhaar', 'card', 'other']);

export const shopOnboardingSchema = z.object({
  shopName: z.string().min(2, 'Shop name must be at least 2 characters').max(120),
  address: z.string().max(240).optional(),
  city: z.string().min(2, 'City is required').max(80),
  state: z.string().max(80).optional(),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode').optional().or(z.literal('')),
  phone: z.string().min(10, 'Enter a valid phone number').max(15).optional().or(z.literal('')),
  upiId: z.string().max(100).optional(),
  defaultLanguage: languageCodeSchema.default('en'),
});

export const productInputSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(140),
  categoryId: z.string().uuid().nullable().optional(),
  sku: z.string().max(64).optional().or(z.literal('')),
  barcode: z.string().max(64).optional().or(z.literal('')),
  unit: z.string().min(1).max(30).default('pcs'),
  purchasePrice: z.coerce.number().min(0, 'Purchase price cannot be negative'),
  sellingPrice: z.coerce.number().min(0, 'Selling price cannot be negative'),
  stockQuantity: z.coerce.number().min(0, 'Stock cannot be negative'),
  lowStockThreshold: z.coerce.number().min(0, 'Threshold cannot be negative').default(5),
});

export const saleItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().positive('Quantity must be greater than 0'),
});

export const createSaleSchema = z.object({
  customerId: z.string().uuid().nullable().optional(),
  paymentMethod: paymentMethodSchema,
  discountAmount: z.number().min(0).default(0),
  taxAmount: z.number().min(0).default(0),
  idempotencyKey: z.string().min(8),
  items: z.array(saleItemInputSchema).min(1, 'Cart cannot be empty'),
});

export const customerInputSchema = z.object({
  name: z.string().min(2, 'Customer name is required').max(120),
  phone: z.string().max(15).optional().or(z.literal('')),
  address: z.string().max(240).optional().or(z.literal('')),
});

export const udhaarPaymentSchema = z.object({
  customerId: z.string().uuid(),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  paymentMethod: z.enum(['cash', 'upi', 'card', 'other']).default('cash'),
  note: z.string().max(240).optional(),
});

export const expenseInputSchema = z.object({
  title: z.string().min(2, 'Expense title is required').max(140),
  categoryId: z.string().uuid().nullable().optional(),
  amount: z.coerce.number().positive('Expense amount must be greater than 0'),
  paymentMethod: z.enum(['cash', 'upi', 'card', 'other']).default('cash'),
  expenseDate: z.string().min(10),
  note: z.string().max(240).optional(),
});

/**
 * Gemini AI Assistant structured action schema.
 * AI proposes an action; backend validates and requires user confirmation for writes.
 */
export const aiIntentSchema = z.discriminatedUnion('intent', [
  z.object({
    intent: z.literal('query_sales'),
    reply: z.string(),
    period: z.enum(['today', 'week', 'month']).default('today'),
  }),
  z.object({
    intent: z.literal('query_low_stock'),
    reply: z.string(),
  }),
  z.object({
    intent: z.literal('query_expenses'),
    reply: z.string(),
    period: z.enum(['today', 'week', 'month']).default('week'),
  }),
  z.object({
    intent: z.literal('query_profit'),
    reply: z.string(),
    period: z.enum(['today', 'week', 'month']).default('month'),
  }),
  z.object({
    intent: z.literal('query_top_products'),
    reply: z.string(),
    period: z.enum(['today', 'week', 'month']).default('today'),
  }),
  z.object({
    intent: z.literal('query_customer_udhaar'),
    reply: z.string(),
    customerName: z.string().min(1),
  }),
  z.object({
    intent: z.literal('propose_add_stock'),
    reply: z.string(),
    requiresConfirmation: z.literal(true),
    productName: z.string().min(1),
    quantityDelta: z.number().positive(),
    unit: z.string().optional(),
  }),
  z.object({
    intent: z.literal('propose_create_product'),
    reply: z.string(),
    requiresConfirmation: z.literal(true),
    productName: z.string().min(1),
    sellingPrice: z.number().min(0),
    purchasePrice: z.number().min(0).default(0),
    stockQuantity: z.number().min(0).default(1),
    unit: z.string().default('pcs'),
  }),
  z.object({
    intent: z.literal('propose_record_udhaar_payment'),
    reply: z.string(),
    requiresConfirmation: z.literal(true),
    customerName: z.string().min(1),
    amount: z.number().positive(),
    paymentMethod: z.enum(['cash', 'upi']).default('cash'),
  }),
  z.object({
    intent: z.literal('clarification'),
    reply: z.string(),
  }),
  z.object({
    intent: z.literal('general_chat'),
    reply: z.string(),
  }),
]);

export type AIResponsePayload = z.infer<typeof aiIntentSchema>;
