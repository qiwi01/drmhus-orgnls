'use client';

import { useEffect, useState } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { changeAdminPassword, DEFAULT_SETTINGS, getAdminPassword, type WebsiteSettings } from '@/lib/admin';

type Notice = { type: 'success' | 'error'; text: string } | null;

export default function SettingsPage() {
  const [settings, setSettingsState] = useState<WebsiteSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => { if (d && typeof d === 'object' && !d.error) setSettingsState(d as WebsiteSettings); })
      .catch(() => { /* keep defaults */ });
  }, []);

  const [tagline, setTagline] = useState(settings.tagline);
  const [heroImages, setHeroImages] = useState<string[]>(settings.heroImages || []);
  const [newImage, setNewImage] = useState('');
  const [heroMsg, setHeroMsg] = useState<Notice>(null);

  const [brandName, setBrandName] = useState(settings.brandName);
  const [contactEmail, setContactEmail] = useState(settings.email);
  const [infoMsg, setInfoMsg] = useState<Notice>(null);

  useEffect(() => {
    setTagline(settings.tagline);
    setHeroImages(settings.heroImages || []);
    setBrandName(settings.brandName);
    setContactEmail(settings.email);
  }, [settings]);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwMsg, setPwMsg] = useState<Notice>(null);

  const saveStoreInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': getAdminPassword() },
        body: JSON.stringify({ brandName: brandName.trim(), email: contactEmail.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setInfoMsg({ type: 'error', text: res.status === 401 ? 'Wrong admin password.' : d.error || 'Could not save.' });
        return;
      }
      setInfoMsg({ type: 'success', text: 'Store details saved.' });
    } catch {
      setInfoMsg({ type: 'error', text: 'Could not save. Please try again.' });
    }
  };

  const saveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = heroImages.map((s) => s.trim()).filter(Boolean);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': getAdminPassword() },
        body: JSON.stringify({ tagline: tagline.trim(), heroImages: cleaned }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setHeroMsg({ type: 'error', text: res.status === 401 ? 'Wrong admin password.' : d.error || 'Could not save hero.' });
        return;
      }
      setHeroImages(cleaned);
      setHeroMsg({ type: 'success', text: 'Hero saved.' });
    } catch {
      setHeroMsg({ type: 'error', text: 'Could not save hero. Please try again.' });
    }
  };

  const addImage = () => {
    const val = newImage.trim();
    if (!val) return;
    setHeroImages((prev) => [...prev, val]);
    setNewImage('');
  };

  const updateImage = (i: number, value: string) => setHeroImages((prev) => prev.map((src, idx) => (idx === i ? value : src)));
  const removeImage = (i: number) => setHeroImages((prev) => prev.filter((_, idx) => idx !== i));

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setPwMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    const result = changeAdminPassword(current, next);
    setPwMsg({ type: result.ok ? 'success' : 'error', text: result.message });
    if (result.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
    }
  };

  return (
    <div className="admin-dashboard">
      <AdminHeader />
      <main className="admin-dashboard-main">
        <div className="admin-dashboard-content">
          <div className="admin-section-header">
            <div>
              <h1 className="admin-section-title">Settings</h1>
              <p className="admin-section-description">
                Manage hero images, store details and your password.
              </p>
            </div>
          </div>

          <div className="admin-settings-grid">
            <form className="admin-settings-group" onSubmit={saveHero}>
              <div className="admin-settings-group-header">Hero Slideshow</div>
              {heroMsg && (
                <div className={`admin-notification ${heroMsg.type === 'success' ? 'admin-notification-success' : 'admin-notification-error'}`}>{heroMsg.text}</div>
              )}
              <div className="admin-form-group">
                <label htmlFor="tagline">Tagline (hero headline)</label>
                <input id="tagline" type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>
              <div className="admin-form-group">
                <label>Images (cycle every 2 seconds)</label>
                <div className="admin-image-list">
                  {heroImages.map((img, i) => (
                    <div className="admin-image-row" key={`${img}-${i}`}>
                      <span className="admin-image-thumb" style={{ backgroundImage: `url(${img})` }} />
                      <input className="admin-image-row-input" type="text" value={img} onChange={(e) => updateImage(i, e.target.value)} />
                      <button type="button" className="admin-btn admin-btn-danger" onClick={() => removeImage(i)}>Remove</button>
                    </div>
                  ))}
                  {heroImages.length === 0 && <p className="admin-section-description">No images yet — add one below.</p>}
                </div>
                <div className="admin-add-row">
                  <input className="admin-add-row-input" type="text" value={newImage} onChange={(e) => setNewImage(e.target.value)} placeholder="/campaign/image.jpg or https://…" />
                  <button type="button" className="admin-btn admin-btn-secondary" onClick={addImage}>+ Add</button>
                </div>
              </div>
              <button type="submit" className="admin-btn admin-btn-primary">Save Hero</button>
            </form>

            <form className="admin-settings-group" onSubmit={savePassword}>
              <div className="admin-settings-group-header">Change Password</div>
              {pwMsg && (
                <div className={`admin-notification ${pwMsg.type === 'success' ? 'admin-notification-success' : 'admin-notification-error'}`}>
                  {pwMsg.text}
                </div>
              )}
              <div className="admin-form-group">
                <label htmlFor="current-password">Current password</label>
                <input id="current-password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
              </div>
              <div className="admin-form-group">
                <label htmlFor="new-password">New password</label>
                <input id="new-password" type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} autoComplete="new-password" />
              </div>
              <div className="admin-form-group">
                <label htmlFor="confirm-password">Confirm new password</label>
                <input id="confirm-password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
              </div>
              <button type="submit" className="admin-btn admin-btn-primary">Update Password</button>
            </form>

            <form className="admin-settings-group" onSubmit={saveStoreInfo}>
              <div className="admin-settings-group-header">Store Information</div>
              {infoMsg && (
                <div className={`admin-notification ${infoMsg.type === 'success' ? 'admin-notification-success' : 'admin-notification-error'}`}>
                  {infoMsg.text}
                </div>
              )}
              <div className="admin-form-group">
                <label htmlFor="brand-name">Brand name</label>
                <input id="brand-name" type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} />
              </div>
              <div className="admin-form-group">
                <label htmlFor="contact-email">Contact email</label>
                <input id="contact-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
              <button type="submit" className="admin-btn admin-btn-primary">Save Store Details</button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
