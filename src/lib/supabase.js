import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  process.env.REACT_APP_SUPABASE_URL || 'https://yycpkepjdgdvsixdtgth.supabase.co';
export const SUPABASE_ANON_KEY =
  process.env.REACT_APP_SUPABASE_ANON_KEY || 'sb_publishable_hpYwrAyO67bLP1-wDhK-zg_mxXebufV';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);