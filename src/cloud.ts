import { createClient } from '@supabase/supabase-js';

// Ces deux valeurs sont publiques par conception : l'accès est limité par les règles de la base.
export const supabase = createClient('https://epgzocaxbnzhwaijttgv.supabase.co', 'sb_publishable_Ep4CCPgJaGu7xVE9awO2LA_9ckHgBZS');
