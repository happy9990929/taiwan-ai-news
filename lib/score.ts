/**
 * 計算文章熱度分數
 * 留言數權重 x2（因留言代表更高互動意願）
 * 加上時效獎勵讓純 RSS 文章也有差異
 */
export function calcScore(
  likes: number,
  comments: number,
  publishedAt: string | null,
): number {
  const interaction = likes + comments * 2;

  if (!publishedAt) return interaction;

  const ageHours = (Date.now() - new Date(publishedAt).getTime()) / 3_600_000;
  let freshness = 0;
  if (ageHours < 6) freshness = 10;
  else if (ageHours < 24) freshness = 5;
  else if (ageHours < 72) freshness = 2;

  return interaction + freshness;
}
