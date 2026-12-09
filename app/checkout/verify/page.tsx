'use client';

import { useEffect, useState } from 'react';

type OrderItem = { name: string; size: string; price: number; qty: number; image: string };
type PendingOrder = { reference: string; items: OrderItem[]; total: number; email: string; name: string };

const money = (n: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

export default function VerifyPage() {
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const [order, setOrder] = useState<PendingOrder | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference') || params.get('trxref') || '';

    let stored: PendingOrder | null = null;
    try {
      stored = JSON.parse(localStorage.getItem('drmhus_pending_order') || 'null') as PendingOrder | null;
    } catch {
      stored = null;
    }

    if (!reference) {
      setStatus('failed');
      setMessage('No transaction reference was provided.');
      return;
    }

    (async () => {
      try {
        const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Verification failed.');

        if (data.status === 'success') {
          setOrder(stored);
          setStatus('success');
          try {
            localStorage.removeItem('drmhus_pending_order');
            localStorage.removeItem('drmhus_cart');
          } catch {
            /* ignore */
          }
        } else {
          setStatus('failed');
          setMessage('Payment has not been completed yet. If you already paid, your bank may still be processing it.');
        }
      } catch (e) {
        setStatus('failed');
        setMessage(e instanceof Error ? e.message : 'Could not verify your payment.');
      }
    })();
  }, []);

  return (
    <main className="verify-page">
      <div className="verify-card">
        {status === 'loading' && (
          <>
            <div className="verify-mark">…</div>
            <h1 className="verify-title">Confirming payment</h1>
            <p className="verify-subtitle">Please wait while we verify your transaction with Paystack.</p>
          </>
        )}

        {status === 'failed' && (
          <>
            <div className="verify-mark">⚠</div>
            <h1 className="verify-title">Payment not confirmed</h1>
            <p className="verify-subtitle">{message || 'We could not confirm your payment.'}</p>
            <a className="verify-button" href="/">BACK TO SHOP</a>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="verify-mark">✓</div>
            <h1 className="verify-title">Order confirmed</h1>
            <p className="verify-subtitle">
              Thank you{order?.name ? `, ${order.name}` : ''}. Your payment was successful and your order has been placed.
            </p>

            {order && order.items.length > 0 && (
              <div className="verify-order">
                {order.items.map((item, i) => (
                  <div className="verify-line" key={`${item.name}-${i}`}>
                    <span>{item.qty} × {item.name} ({item.size})</span>
                    <strong>{money(item.price * item.qty)}</strong>
                  </div>
                ))}
                <div className="verify-total">
                  <span>TOTAL</span>
                  <strong>{money(order.total)}</strong>
                </div>
              </div>
            )}

            <a className="verify-button" href="/">CONTINUE SHOPPING ↗</a>
          </>
        )}
      </div>
    </main>
  );
}