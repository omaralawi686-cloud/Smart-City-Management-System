// Supabase client configuration.
// Replace the placeholders with your team's Supabase project URL and publishable key.
// Never put a Supabase secret/service_role key in browser code.

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://kkfdrrxgfreygabtbnif.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_7QPd1k7EcFw4V0ZWJ5qgwQ_GiXz3ok5';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
