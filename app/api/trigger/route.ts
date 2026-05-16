import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { fetchAllArticles } from '@/lib/fetchers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST() {
  const allowManualRefresh = process.env.NODE_ENV !== 'production'
    || process.env.ALLOW_PUBLIC_REFRESH === 'true';

  if (!allowManualRefresh) {
    return NextResponse.json({ error: 'Manual refresh is disabled' }, { status: 403 });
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
