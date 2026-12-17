import { createClient } from '@supabase/supabase-js';

// Environment values (set in frontend/.env) take priority.
// The fallbacks match the project client already committed in smart-city-integration/config.
// Only a PUBLISHABLE / anon key belongs in browser code — never the service_role key.
const FALLBACK_URL = 'https://kkfdrrxgfreygabtbnif.supabase.co';
const FALLBACK_KEY = 'sb_publishable_7QPd1k7EcFw4V0ZWJ5qgwQ_GiXz3ok5';

const env = import.meta.env || {};
export const SUPABASE_URL = env.VITE_SUPABASE_URL || FALLBACK_URL;
export const SUPABASE_KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY || FALLBACK_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
