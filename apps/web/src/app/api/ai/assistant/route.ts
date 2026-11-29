import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { createClient as createSupabaseJsClient } from '@supabase/supabase-js';
import { aiIntentSchema, AI_MODEL_OPTIONS, calculateProfitMetrics } from '@kirana/shared';
import { createClient as createServerClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    const supabase = bearerToken
      ? createSupabaseJsClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          { global: { headers: { Authorization: `Bearer ${bearerToken}` } } }
        )
      : await createServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser(bearerToken ?? undefined);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as {
      message?: string;
      shopId?: string;
      language?: string;
      model?: string;
    };

    const userMessage = body.message?.trim();
    const shopId = body.shopId;

    if (!userMessage || !shopId) {
      return NextResponse.json({ error: 'Message and shopId are required' }, { status: 400 });
    }

    const { data: member } = await supabase
      .from('shop_members')
      .select('id')
      .eq('shop_id', shopId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (!member) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        intent: 'general_chat',
        reply:
          'GEMINI_API_KEY is not configured yet in apps/web/.env.local. Add your Google Gemini API key to enable live AI responses.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const systemPrompt = `You are Kirana AI, a helpful assistant for Indian kirana shopkeepers.
Respond ONLY with valid JSON matching one of these intents:
- {"intent":"query_sales","reply":"...","period":"today|week|month"}
- {"intent":"query_low_stock","reply":"..."}
- {"intent":"query_expenses","reply":"...","period":"today|week|month"}
- {"intent":"query_profit","reply":"...","period":"today|week|month"}
- {"intent":"query_top_products","reply":"...","period":"today|week|month"}
- {"intent":"query_customer_udhaar","reply":"...","customerName":"..."}
- {"intent":"propose_add_stock","reply":"...","requiresConfirmation":true,"productName":"...","quantityDelta":5,"unit":"kg"}
- {"intent":"propose_create_product","reply":"...","requiresConfirmation":true,"productName":"...","sellingPrice":10,"purchasePrice":8,"stockQuantity":1,"unit":"pcs"}
- {"intent":"propose_record_udhaar_payment","reply":"...","requiresConfirmation":true,"customerName":"...","amount":500,"paymentMethod":"cash|upi"}
- {"intent":"clarification","reply":"..."}
- {"intent":"general_chat","reply":"..."}

Use "propose_create_product" when the user mentions a price (e.g., "of ₹10") or asks to add a new item that may not exist yet. Use "propose_add_stock" when adding quantity to an existing item without specifying a price.

User preferred language code: ${body.language || 'en'}. Reply naturally in that language (or Hinglish if the user wrote in Hinglish).`;

    const allowedModels = AI_MODEL_OPTIONS.map((m) => m.id).filter((id) => id !== 'auto');
    const requestedModel = body.model && allowedModels.includes(body.model as (typeof allowedModels)[number])
      ? body.model
      : null;

    const candidateModels = requestedModel
      ? [requestedModel]
      : [
          'gemini-3.5-flash',
          'gemini-3.8-flash',
          'gemini-3.7-flash',
          'gemini-3.5-flash-lite',
          'gemini-3.1-flash-lite',
          'gemini-flash-latest',
        ];

    let result: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        result = await ai.models.generateContent({
          model,
          contents: userMessage,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
          },
        });
        break;
      } catch (err) {
        lastError = err;
        console.warn(`Gemini model ${model} failed, trying fallback...`, err);
      }
    }

    if (!result) {
      throw lastError ?? new Error('All Gemini models failed');
    }

    const rawText = result.text ?? '{}';
    const parsed = aiIntentSchema.safeParse(JSON.parse(rawText));

    if (!parsed.success) {
      return NextResponse.json({
        intent: 'general_chat',
        reply: 'Could you please rephrase with a specific product, customer, or date?',
      });
    }

    const action = parsed.data;
    const now = new Date();
    const periodSince = (period: 'today' | 'week' | 'month') =>
      period === 'today'
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : period === 'week'
          ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
          : new Date(now.getFullYear(), now.getMonth(), 1);

    if (action.intent === 'query_sales') {
      const since = periodSince(action.period);
      const { data: sales } = await supabase
        .from('sales')
        .select('total_amount')
        .eq('shop_id', shopId)
        .gte('created_at', since.toISOString());

      const total = (sales ?? []).reduce((a, s) => a + Number(s.total_amount || 0), 0);
      return NextResponse.json({ ...action, data: { count: sales?.length ?? 0, total } });
    }

    if (action.intent === 'query_low_stock') {
      const { data: prods } = await supabase
        .from('products')
        .select('name, stock_quantity, low_stock_threshold, unit')
        .eq('shop_id', shopId)
        .eq('is_active', true);

      const low = (prods ?? []).filter(
        (p) => Number(p.stock_quantity) <= Number(p.low_stock_threshold)
      );
      return NextResponse.json({ ...action, data: { items: low } });
    }

    if (action.intent === 'query_expenses') {
      const since = periodSince(action.period);
      const { data: exps } = await supabase
        .from('expenses')
        .select('amount')
        .eq('shop_id', shopId)
        .gte('expense_date', since.toISOString().slice(0, 10));

      const total = (exps ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);
      return NextResponse.json({ ...action, data: { count: exps?.length ?? 0, total } });
    }

    if (action.intent === 'query_profit') {
      const since = periodSince(action.period);
      const [{ data: salesRows }, { data: expRows }] = await Promise.all([
        supabase
          .from('sales')
          .select('total_amount, sale_items(quantity, purchase_price_snapshot)')
          .eq('shop_id', shopId)
          .gte('created_at', since.toISOString()),
        supabase
          .from('expenses')
          .select('amount')
          .eq('shop_id', shopId)
          .gte('expense_date', since.toISOString().slice(0, 10)),
      ]);

      let revenue = 0;
      let cogs = 0;
      for (const s of (salesRows ?? []) as {
        total_amount: number;
        sale_items?: { quantity: number; purchase_price_snapshot: number }[];
      }[]) {
        revenue += Number(s.total_amount || 0);
        for (const it of s.sale_items ?? []) {
          cogs += Number(it.purchase_price_snapshot || 0) * Number(it.quantity || 0);
        }
      }
      const expenses = (expRows ?? []).reduce((a, e) => a + Number(e.amount || 0), 0);
      const metrics = calculateProfitMetrics({ revenue, cogs, expenses });
      return NextResponse.json({ ...action, data: metrics });
    }

    if (action.intent === 'query_top_products') {
      const since = periodSince(action.period);
      const { data: salesRows } = await supabase
        .from('sales')
        .select('sale_items(product_name, quantity, line_total)')
        .eq('shop_id', shopId)
        .gte('created_at', since.toISOString());

      const agg = new Map<string, { name: string; qty: number; revenue: number }>();
      for (const s of (salesRows ?? []) as {
        sale_items?: { product_name: string; quantity: number; line_total: number }[];
      }[]) {
        for (const it of s.sale_items ?? []) {
          const prev = agg.get(it.product_name) ?? { name: it.product_name, qty: 0, revenue: 0 };
          prev.qty += Number(it.quantity || 0);
          prev.revenue += Number(it.line_total || 0);
          agg.set(it.product_name, prev);
        }
      }
      const top = Array.from(agg.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
      return NextResponse.json({ ...action, data: { items: top } });
    }

    if (action.intent === 'query_customer_udhaar') {
      const { data: custs } = await supabase
        .from('customers')
        .select('id, name, credit_balance')
        .eq('shop_id', shopId)
        .ilike('name', `%${action.customerName}%`);

      return NextResponse.json({ ...action, data: { customers: custs ?? [] } });
    }

    return NextResponse.json(action);
  } catch (err) {
    console.error('AI assistant error:', err);
    return NextResponse.json(
      { error: 'Unable to process AI request right now.' },
      { status: 500 }
    );
  }
}
