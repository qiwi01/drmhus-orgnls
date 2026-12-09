// Server-only website settings, persisted in Supabase so changes apply to all visitors.
import { getSupabaseAdmin } from '@/lib/supabase';
import { DEFAULT_SETTINGS, type WebsiteSettings } from '@/lib/admin';

const TABLE = 'site_settings';

function pickHeroImages(stored?: Partial<WebsiteSettings>): string[] {
  return stored?.heroImages && stored.heroImages.length ? stored.heroImages : DEFAULT_SETTINGS.heroImages;
}

export async function getSiteSettings(): Promise<WebsiteSettings> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from(TABLE).select('data').eq('id', 1).maybeSingle();
  if (error) throw new Error(`Could not load settings: ${error.message}`);
  const stored = (data?.data ?? {}) as Partial<WebsiteSettings>;
  return { ...DEFAULT_SETTINGS, ...stored, heroImages: pickHeroImages(stored) };
}

export async function saveSiteSettings(patch: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
  const supabase = getSupabaseAdmin();
  const current = await getSiteSettings();
  const merged: WebsiteSettings = {
    ...current,
    ...patch,
    heroImages: patch.heroImages && patch.heroImages.length ? patch.heroImages : current.heroImages,
  };
  const { error } = await supabase
    .from(TABLE)
    .upsert({ id: 1, data: merged, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) throw new Error(`Could not save settings: ${error.message}`);
  return merged;
}