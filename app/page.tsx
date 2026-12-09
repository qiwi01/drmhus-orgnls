'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { DEFAULT_SETTINGS, type WebsiteSettings } from '@/lib/admin';

type Product = { id: string; name: string; price: number; image: string; description: string; stock: number; sizes: string[]; tag: string };
const products: Product[] = [
  { id: 'limited-tee', name: 'Limited Edition Logo Tee', price: 33000, image: '/products/limited-edition-logo-tee.jpg', description: 'A white tee with a minimal front mark and ticket-inspired back graphic.', stock: 5, sizes: ['S', 'M', 'L', 'XL'], tag: 'LIMITED EDITION' },
  { id: 'ringer-tee', name: 'Ringer Graphic Tee', price: 35000, image: '/products/ringer-graphic-tee.jpg', description: 'A contrast-trim tee with a planetary chest graphic and bold back print.', stock: 8, sizes: ['S', 'M', 'L', 'XL'], tag: 'NEW ARRIVAL' },
];
type CartLine = { product: Product; size: string; qty: number };
const money = (n: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);
const CART_KEY = 'drmhus_cart';
const PENDING_ORDER_KEY = 'drmhus_pending_order';
const readStoredCart = (): CartLine[] => {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]') as CartLine[]; } catch { return []; }
};

export default function Home() {
  const reduceMotion = useReducedMotion();
  const [cart, setCart] = useState<CartLine[]>(readStoredCart);
  const [selected, setSelected] = useState<Product | null>(null);
  const [size, setSize] = useState('M');
  const [bagOpen, setBagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [settings, setSettingsState] = useState<WebsiteSettings>(DEFAULT_SETTINGS);
  const [heroIndex, setHeroIndex] = useState(0);
  const heroImages = settings.heroImages && settings.heroImages.length ? settings.heroImages : DEFAULT_SETTINGS.heroImages;
  const totalItems = cart.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = cart.reduce((sum, line) => sum + line.product.price * line.qty, 0);
  const enter = reduceMotion ? {} : { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { duration: 0.65, ease: 'easeOut' as const } };

  function addToCart(product: Product, chosenSize: string) {
    const existing = cart.find(line => line.product.id === product.id && line.size === chosenSize);
    const currentQty = existing?.qty ?? 0;
    if (currentQty >= product.stock) { setNotice('That size has reached the available stock quantity.'); return; }
    setCart(prev => existing ? prev.map(line => line.product.id === product.id && line.size === chosenSize ? { ...line, qty: line.qty + 1 } : line) : [...prev, { product, size: chosenSize, qty: 1 }]);
    setNotice(`${product.name} · size ${chosenSize} added to bag`);
    setSelected(null);
    setBagOpen(true);
  }
  function changeQty(id: string, chosenSize: string, delta: number) {
    setCart(prev => prev.flatMap(line => {
      if (line.product.id !== id || line.size !== chosenSize) return [line];
      const qty = Math.min(line.product.stock, line.qty + delta);
      return qty <= 0 ? [] : [{ ...line, qty }];
    }));
  }

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage may be unavailable */ }
  }, [cart]);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => { if (d && typeof d === 'object' && !d.error) setSettingsState(d as WebsiteSettings); })
      .catch(() => { /* keep defaults */ });
  }, []);

  useEffect(() => {
    if (heroImages.length <= 1) return;
    const id = setInterval(() => setHeroIndex((i) => (i + 1) % heroImages.length), 2000);
    return () => clearInterval(id);
  }, [heroImages.length]);

  async function handleCheckout() {
    if (subtotal <= 0) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setPayError('Enter a valid email address to continue.'); return; }
    setPaying(true);
    setPayError('');
    try {
      const res = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), items: cart.map(line => ({ name: line.product.name, price: line.product.price, qty: line.qty, size: line.size })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not start payment.');
      const items = cart.map(line => ({ name: line.product.name, size: line.size, price: line.product.price, qty: line.qty, image: line.product.image }));
      localStorage.setItem(PENDING_ORDER_KEY, JSON.stringify({ reference: data.reference, items, total: subtotal, email: email.trim(), name: name.trim() }));
      window.location.href = data.authorizationUrl;
    } catch (e) {
      setPaying(false);
      setPayError(e instanceof Error ? e.message : 'Could not start payment. Please try again.');
    }
  }

  return <main>
    <div className="announcement">{settings.announcement}</div>
    <header className="nav">
      <button className="menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'CLOSE' : 'MENU'}</button>
      <a className="wordmark" href="#top" aria-label="DRMHUS ORGNLS home">DRMHUS <span>ORGNLS.</span></a>
      <nav className={menuOpen ? 'nav-links nav-links-open' : 'nav-links'}>
        <a href="#shop" onClick={() => setMenuOpen(false)}>SHOP</a><a href="#newsletter" onClick={() => setMenuOpen(false)}>UPDATES</a>
      </nav>
      <button className="bag-button" onClick={() => setBagOpen(true)}>BAG <span>({totalItems})</span></button>
    </header>

    <section className="hero" id="top" aria-label="DRMHUS ORGNLS — Made for the real ones">
      <div className="hero-slideshow" aria-hidden="true">
        {heroImages.map((src, i) => (
          <motion.div
            key={`${src}-${i}`}
            className="hero-slide"
            style={{ backgroundImage: `url(${src})` }}
            initial={false}
            animate={{ opacity: i === heroIndex ? 1 : 0, scale: i === heroIndex ? (reduceMotion ? 1 : 1.08) : 1 }}
            transition={{ opacity: { duration: reduceMotion ? 0.4 : 0.9, ease: 'easeInOut' }, scale: { duration: reduceMotion ? 0 : 6, ease: 'linear' } }}
          />
        ))}
      </div>
      <div className="hero-overlay" aria-hidden="true" />
      <motion.div className="hero-copy" initial={reduceMotion ? false : { opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: 'easeOut' }}>
        <p className="eyebrow">{settings.brandName}</p>
        <h1>{settings.tagline}</h1>
        <a className="cta-link" href="#shop">SHOP THE DROP <span>↗</span></a>
      </motion.div>
      {heroImages.length > 1 && (
        <div className="hero-dots">
          {heroImages.map((src, i) => (
            <button key={`dot-${i}`} className={i === heroIndex ? 'hero-dot hero-dot-active' : 'hero-dot'} onClick={() => setHeroIndex(i)} aria-label={`Show slide ${i + 1}`} />
          ))}
        </div>
      )}
    </section>

    <section className="shop-section section-pad" id="shop">
      <motion.div className="section-heading" {...enter}><h2>SHOP<span>.</span></h2></motion.div>
      <div className="product-grid">
        {products.map((product, i) => <motion.article className="product-card" key={product.id} {...enter} transition={reduceMotion ? undefined : { duration: 0.6, delay: i * 0.12 }}>
          <button className="product-image-button" onClick={() => { setSelected(product); setSize('M'); }} aria-label={`View ${product.name}`}>
            <div className="product-image"><Image src={product.image} alt={`${product.name}, front and back product views`} fill sizes="(max-width: 700px) 100vw, 50vw" style={{ objectFit: 'cover' }} /><span className="product-tag">{product.tag}</span><span className="quick-view">QUICK VIEW ↗</span></div>
          </button>
          <div className="product-info"><div><h3>{product.name}</h3><p>{product.stock} available · Sizes S–XL</p></div><strong>{money(product.price)}</strong></div>
          <button className="add-button" onClick={() => { setSelected(product); setSize('M'); }}>SELECT SIZE <span>+</span></button>
        </motion.article>)}
      </div>
    </section>

    <section className="newsletter section-pad" id="newsletter"><motion.div {...enter}><p className="eyebrow">STAY IN THE LOOP</p><h2>THE NEXT DROP<br/>WON&apos;T WAIT<span>.</span></h2><p className="newsletter-note">New releases, restocks and brand updates. Straight to your inbox.</p><form onSubmit={e => { e.preventDefault(); setNotice('Newsletter signup is a design preview. Email collection will be connected before launch.'); }} className="newsletter-form"><label className="sr-only" htmlFor="email">Email address</label><input id="email" type="email" required placeholder="YOUR EMAIL ADDRESS"/><button type="submit">SIGN ME UP ↗</button></form><small>By signing up, you agree to receive updates from DRMHUS ORGNLS.</small></motion.div></section>

    <footer className="footer"><a className="wordmark footer-mark" href="#top">DRMHUS <span>ORGNLS.</span></a><div><a href="#shop">SHOP</a><a href="#newsletter">UPDATES</a><a href={`mailto:${settings.email}`}>CONTACT</a></div><small>© {new Date().getFullYear()} DRMHUS ORGNLS.</small></footer>

    <div className="mobile-action-bar" aria-label="Quick shopping actions"><a href="#shop" onClick={() => setMenuOpen(false)}>SHOP THE DROP <span>↗</span></a><button onClick={() => setBagOpen(true)}>BAG <span>({totalItems})</span></button></div>

    <AnimatePresence>{selected && <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}><motion.div className="detail-panel" initial={reduceMotion ? false : { x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} onClick={e => e.stopPropagation()}><button className="close-button" onClick={() => setSelected(null)} aria-label="Close product details">×</button><div className="detail-image"><Image src={selected.image} alt={`${selected.name} front and back`} fill sizes="(max-width: 700px) 100vw, 45vw" style={{ objectFit: 'cover' }}/></div><div className="detail-copy"><p className="eyebrow">{selected.tag}</p><h2>{selected.name}</h2><strong className="detail-price">{money(selected.price)}</strong><p>{selected.description}</p><p className="field-label">SELECT SIZE</p><div className="size-options">{selected.sizes.map(s => <button key={s} className={size === s ? 'size-option size-active' : 'size-option'} onClick={() => setSize(s)}>{s}</button>)}</div><p className="stock-note">{selected.stock} units available across listed sizes. Exact per-size stock is not yet configured.</p><button className="primary-button" onClick={() => addToCart(selected, size)}>ADD TO BAG — {money(selected.price)}</button></div></motion.div></motion.div>}</AnimatePresence>

    <AnimatePresence>{bagOpen && <motion.div className="overlay bag-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBagOpen(false)}><motion.aside className="bag-panel" initial={reduceMotion ? false : { x: 80 }} animate={{ x: 0 }} exit={{ x: 80 }} onClick={e => e.stopPropagation()}><div className="bag-head"><div><p className="eyebrow">YOUR SELECTION</p><h2>YOUR BAG ({totalItems})</h2></div><button className="close-button" onClick={() => setBagOpen(false)} aria-label="Close bag">×</button></div>{cart.length === 0 ? <div className="empty-bag"><p>Nothing here yet.</p><button className="primary-button" onClick={() => setBagOpen(false)}>BACK TO SHOP</button></div> : <><div className="bag-lines">{cart.map(line => <div className="bag-line" key={`${line.product.id}-${line.size}`}><div className="bag-thumb"><Image src={line.product.image} alt="" fill sizes="90px" style={{ objectFit: 'cover' }}/></div><div className="bag-line-info"><strong>{line.product.name}</strong><span>SIZE: {line.size}</span><span>{money(line.product.price)}</span><div className="qty-control"><button onClick={() => changeQty(line.product.id, line.size, -1)} aria-label="Decrease quantity">−</button><span>{line.qty}</span><button onClick={() => changeQty(line.product.id, line.size, 1)} aria-label="Increase quantity">+</button></div></div></div>)}</div><div className="bag-total"><div><span>SUBTOTAL</span><strong>{money(subtotal)}</strong></div><p>Shipping and any applicable discounts are calculated at checkout.</p><div className="checkout-form">
            <label className="sr-only" htmlFor="checkout-email">Email address</label>
            <input id="checkout-email" className="checkout-field" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="EMAIL ADDRESS" autoComplete="email" />
            <label className="sr-only" htmlFor="checkout-name">Full name</label>
            <input id="checkout-name" className="checkout-field" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="FULL NAME" autoComplete="name" />
            <button className="primary-button" disabled={paying} onClick={handleCheckout}>{paying ? 'PREPARING PAYMENT…' : `PAY ${money(subtotal)} ↗`}</button>
            {payError && <p className="checkout-error">{payError}</p>}
            <small className="checkout-note">You&apos;ll be redirected to Paystack to complete payment securely.</small>
          </div></div></>}</motion.aside></motion.div>}</AnimatePresence>
    <AnimatePresence>{notice && <motion.div className="toast" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></motion.div>}</AnimatePresence>
  </main>;
}
