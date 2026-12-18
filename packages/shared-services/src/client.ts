import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from '@woodcraft/shared-types';

export type WoodcraftClient = SupabaseClient<Database>;

/**
 * Creates the Supabase client used by every app. Only the public anon /
 * publishable key may be passed here – never the service-role key.
 */
export function createWoodcraftClient(
  url: string,
  anonKey: string,
  options: SupabaseClientOptions<'public'> = {},
): WoodcraftClient {
  if (!url || !anonKey) {
    throw new Error('Supabase URL and anon key are required. Copy .env.example to .env and fill them in.');
  }
  if (/service_role|sb_secret_/.test(anonKey) || decodeRole(anonKey) === 'service_role') {
    throw new Error('Refusing to start: a service-role key must never be shipped in a client app.');
  }
  return createClient<Database>(normaliseUrl(url), anonKey, options);
}

/** Accepts the project URL even if the REST endpoint (…/rest/v1/) was pasted by mistake. */
export function normaliseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
}

function decodeRole(key: string): string | null {
  const payload = key.split('.')[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(globalThis.atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}
