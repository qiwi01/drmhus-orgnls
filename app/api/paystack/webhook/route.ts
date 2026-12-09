import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { saveOrder, type OrderItem } from '@/lib/orders';

export const runtime = 'nodejs';

type PaystackEvent = {
  event?: string;
  data?: {
    reference?: string;
    amount?: number;
    currency?: string;
    status?: string;
    paid_at?: string;
    customer?: { email?: string };
    metadata?: { customer_name?: string; order_total?: number; order_items?: string };
  };
};

export async function POST(req: Request) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ error: 'Payment is not configured on the server.' }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-paystack-signature') || '';
  const expected = createHmac('sha512', secretKey).update(rawBody).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 });
  }

  let event: PaystackEvent;
  try {
    event = JSON.parse(rawBody) as PaystackEvent;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  // Record the order when Paystack confirms a successful charge.
  if (event.event === 'charge.success') {
    const data = event.data ?? {};
    const reference = data.reference ?? '';

    let items: OrderItem[] = [];
    try {
      const parsed = JSON.parse(data.metadata?.order_items || '[]');
      if (Array.isArray(parsed)) items = parsed as OrderItem[];
    } catch {
      items = [];
    }

    try {
      await saveOrder({
        id: `order_${reference || Date.now()}`,
        reference,
        email: data.customer?.email ?? '',
        name: data.metadata?.customer_name ?? '',
        amount: data.amount ?? 0,
        currency: data.currency ?? 'NGN',
        status: data.status ?? 'success',
        paid_at: data.paid_at ?? '',
        items,
        created_at: new Date().toISOString(),
      });
    } catch (e) {
      // Return 5xx so Paystack retries the event later, rather than acknowledging a failed write.
      return NextResponse.json(
        { error: `Order not recorded: ${e instanceof Error ? e.message : 'unknown error'}` },
        { status: 500 },
      );
    }
  }

  // Always acknowledge receipt so Paystack does not keep retrying.
  return NextResponse.json({ received: true }, { status: 200 });
}