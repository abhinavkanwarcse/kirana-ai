/**
 * Safe decimal/paise arithmetic for Indian Rupees (₹).
 * Avoids IEEE-754 floating-point drift on financial totals.
 */

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function addMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) + toPaise(b));
}

export function subtractMoney(a: number, b: number): number {
  return fromPaise(toPaise(a) - toPaise(b));
}

export function multiplyMoney(unitPrice: number, quantity: number): number {
  return fromPaise(Math.round(toPaise(unitPrice) * quantity));
}

/**
 * Format a number in Indian Rupee notation (e.g. ₹12,450 or ₹1,24,500.50).
 */
export function formatINR(amount: number, options?: { showDecimals?: boolean }): string {
  const showDecimals = options?.showDecimals ?? amount % 1 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount);
}

/**
 * Compute revenue, COGS, gross profit, and estimated net profit cleanly.
 * Never presents revenue as profit.
 */
export function calculateProfitMetrics(params: {
  revenue: number;
  cogs: number;
  expenses: number;
}) {
  const grossProfit = subtractMoney(params.revenue, params.cogs);
  const netProfit = subtractMoney(grossProfit, params.expenses);
  const grossMarginPct = params.revenue > 0 ? Math.round((grossProfit / params.revenue) * 1000) / 10 : 0;
  const netMarginPct = params.revenue > 0 ? Math.round((netProfit / params.revenue) * 1000) / 10 : 0;

  return {
    revenue: fromPaise(toPaise(params.revenue)),
    cogs: fromPaise(toPaise(params.cogs)),
    expenses: fromPaise(toPaise(params.expenses)),
    grossProfit,
    netProfit,
    grossMarginPct,
    netMarginPct,
  };
}

/**
 * Build a standard NPCI UPI deep-link URI for dynamic QR code generation.
 */
export function buildUpiPaymentUri(params: {
  upiId: string;
  shopName: string;
  amount: number;
  note?: string;
}): string {
  const pa = params.upiId.trim();
  const pn = encodeURIComponent(params.shopName.trim() || 'Kirana Store');
  const am = Math.max(0, params.amount).toFixed(2);
  const tn = encodeURIComponent(params.note?.trim() || 'Kirana Bill Payment');
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}
