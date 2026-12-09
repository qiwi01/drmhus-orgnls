import { NextResponse } from 'next/server';

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

export async function GET(req: Request) {
  if (!PAYSTACK_SECRET) {
    return NextResponse.json({ error: 'Payment is not configured on the server.' }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const reference = searchParams.get('reference');

  if (!reference) {
    return NextResponse.json({ error: 'Missing transaction reference.' }, { status: 400 });
  }

  try {
    const upstream = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } },
    );

    const data = (await upstream.json().catch(() => null)) as {
      status?: boolean;
      message?: string;
      data?: {
        reference?: string;
        status?: string;
        amount?: number;
        paid_at?: string;
        customer?: { email?: string };
      };
    } | null;

    if (!upstream.ok || !data?.status || !data?.data) {
      return NextResponse.json(
        { error: data?.message || 'Could not verify the transaction.' },
        { status: 502 },
      );
    }

    return NextResponse.json({
      reference: data.data.reference,
      status: data.data.status,
      amount: data.data.amount,
      paidAt: data.data.paid_at,
      customerEmail: data.data.customer?.email,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Server error. Please try again.' },
      { status: 500 },
    );
  }
}