import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { devGalleryFetch } from './dev-gallery-fetch';
import { getServerDatabaseConfig } from './database-config';

let adminClient: SupabaseClient | undefined;

// Only server components and API handlers may import this client. Management
// endpoints authorize ADMIN_API_TOKEN before executing any write.
export function getSupabaseAdmin() {
  if (!adminClient) {
    const { url, key } = getServerDatabaseConfig(process.env);
    const proxy = process.env.NODE_ENV === 'development' && !process.env.VERCEL && process.env.SUPABASE_DEV_READ_PROXY;
    adminClient = createClient(url, key, {
      ...(proxy ? { global: { fetch: devGalleryFetch(url, proxy) } } : {}),
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return adminClient;
}
