import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// 前端用（受 RLS 限制）
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 後端 API Route 用（略過 RLS，僅在伺服器端呼叫）
export function getSupabaseAdmin() {
  return createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}
