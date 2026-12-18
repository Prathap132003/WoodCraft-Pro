import { createServices, createWoodcraftClient } from '@woodcraft/shared-services';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createWoodcraftClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
});

export const services = createServices(supabase);

export const BUSINESS_WHATSAPP = (import.meta.env.VITE_BUSINESS_WHATSAPP as string | undefined) ?? '';
