import { createClient } from '@supabase/supabase-js'

// 1. Paste the URL you found in the "Data API" tab here
const supabaseUrl = 'https://qjesfgavgumflirhmhqx.supabase.co'

// 2. Paste the "Publishable key" from your screenshot here
const supabaseKey = 'sb_publishable_wA0jh0Y5rDvI302RBntocA_MjYASUbh' // (Paste your full key)

export const supabase = createClient(supabaseUrl, supabaseKey)