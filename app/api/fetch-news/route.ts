import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { fetchAllArticles } from '@/lib/fetchers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  // 有設定 CRON_SECRET 時才驗證（本機開發可不設）
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();

  try {
    const { articles, stats } = await fetchAllArticles();

    if (articles.length > 0) {
      const { error } = await admin
        .from('articles')
        .upsert(articles, { onConflict: 'url', ignoreDuplicates: false });

      if (error) throw error;
    }

    // 清理 30 天前的舊文章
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
    console.error('[fetch-news] error:', msg);

    admin
      .from('fetch_logs')
      .insert({ articles_count: 0, status: 'error', details: { error: msg } })
      .then(() => {}, () => {});

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
