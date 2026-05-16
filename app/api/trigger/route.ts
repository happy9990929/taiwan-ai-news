import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { fetchAllArticles } from '@/lib/fetchers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// 手動觸發端點，不需要 CRON_SECRET（供前端按鈕使用）
export async function POST() {
  const admin = getSupabaseAdmin();

  try {
    const { articles, stats } = await fetchAllArticles();

    if (articles.length > 0) {
      const { error } = await admin
        .from('articles')
        .upsert(articles, { onConflict: 'url', ignoreDuplicates: false });

      if (error) throw error;
    }

    const cutoff = new Date(Date.now() - 30 * 24 * 3600_000).toISOString();
    await admin.from('articles').delete().lt('created_at', cutoff);

    await admin.from('fetch_logs').insert({
      articles_count: articles.length,
      status: 'success',
      details: stats,
    });

    return NextResponse.json({ success: true, count: articles.length, stats });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
