import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const revalidate = 300; // 5 分鐘快取

export async function GET() {
  const [articlesRes, logRes] = await Promise.all([
    supabase
      .from('articles')
      .select('*')
      .neq('source', 'PTT')
      .order('published_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('fetch_logs')
      .select('fetched_at')
      .eq('status', 'success')
      .order('fetched_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (articlesRes.error) {
    return NextResponse.json({ error: articlesRes.error.message }, { status: 500 });
  }

  return NextResponse.json({
    articles: articlesRes.data ?? [],
    lastFetched: logRes.data?.fetched_at ?? null,
  });
}
