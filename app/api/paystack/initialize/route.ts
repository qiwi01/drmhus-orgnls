import { NextResponse } from 'next/server';

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

type CheckoutItem = { name: string; price: number; qty: number; size?: string };

function requestOrigin(req: Request): string {
  if (SITE_URL) return SITE_URL.replace(/\/+$/, '');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const proto = req.headers.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return host ? `${proto}://${host}` : '';
}

export async function POST(req: Request) {
  if (!PAYSTACK_SECRET) {
    return NextResponse.json({ error: 'Payment is not configured on the server.' }, { status: 500 });
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      name?: string;
      items?: CheckoutItem[];
    } | null;

    const email = body?.email?.trim();
    const name = body?.name?.trim() ?? '';
    const items = body?.items;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });
    }

    const amountNaira = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0);
    if (amountNaira <= 0) {
      return NextResponse.json({ error: 'Invalid order total.' }, { status: 400 });
    }

    const origin = requestOrigin(req);
    const summary = items
      .map((i) => `${i.qty} × ${i.name}${i.size ? ` (${i.size})` : ''}`)
      .join(', ')
      .slice(0, 500);

    const upstream = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountNaira * 100, // Paystack expects the smallest unit (kobo)
        currency: 'NGN',
        callback_url: origin ? `${origin}/checkout/verify` : undefined,
        metadata: {
          customer_name: name,
          order_summary: summary,
          order_total: amountNaira,
          order_items: JSON.stringify(items),
          cancel_action: origin || undefined,
        },
      }),
    });

    const data = (await upstream.json().catch(() => null)) as {
      status?: boolean;
      message?: string;
      data?: { reference?: string; authorization_url?: string };
    } | null;

    if (!upstream.ok || !data?.status || !data?.data?.authorization_url) {
      return NextResponse.json(
        { error: data?.message || 'Payment initialization failed. Please try again.' },
        { status: 502 },
      );
    }

    return NextResponse.json({
      reference: data.data.reference,
      authorizationUrl: data.data.authorization_url,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Server error. Please try again.' },
      { status: 500 },
    );
  }
}