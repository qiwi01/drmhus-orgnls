// Server-only order storage, backed by Supabase.
import { getSupabaseAdmin } from '@/lib/supabase';

export type OrderItem = { name: string; size?: string; price: number; qty: number };

export type StoredOrder = {
  id: string;
  reference: string;
  email: string;
  name: string;
  amount: number; // in kobo
  currency: string;
  status: string;
  paid_at: string;
  items: OrderItem[];
  created_at: string;
};

const ORDERS_TABLE = 'orders';

export async function saveOrder(order: StoredOrder): Promise<StoredOrder> {
  const supabase = getSupabaseAdmin();
  // Upsert on `reference` so a replayed webhook event is idempotent (no duplicates).
  const { data, error } = await supabase
    .from(ORDERS_TABLE)
    .upsert(order, { onConflict: 'reference' })
    .select()
    .single();

  if (error) throw new Error(`Failed to save order: ${error.message}`);
  return (data as StoredOrder) ?? order;
}

export async function getOrders(): Promise<StoredOrder[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from(ORDERS_TABLE)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch orders: ${error.message}`);
  return (data as StoredOrder[]) ?? [];
}