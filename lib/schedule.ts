import vercelConfig from '@/vercel.json';

const TAIPEI_UTC_OFFSET = 8;

/** cron 的 "分 時 * * *"（UTC）→ 台北時間 "HH:MM"；非固定時刻的排程回傳 null */
function cronToTaipeiTime(schedule: string): string | null {
  const [minute, hour] = schedule.trim().split(/\s+/);
  const m = Number(minute);
  const h = Number(hour);
  if (!Number.isInteger(m) || !Number.isInteger(h)) return null;

  const taipeiHour = (h + TAIPEI_UTC_OFFSET) % 24;
  return `${String(taipeiHour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 從 vercel.json 推導出的抓取時刻（台北時間），改排程時畫面文案會自動跟著變 */
export const FETCH_SCHEDULE_TIMES: string[] = (vercelConfig.crons ?? [])
  .map((cron) => cronToTaipeiTime(cron.schedule))
  .filter((time): time is string => time !== null)
  .sort();

// Vercel Hobby 的 cron 只保證「在指定的那個小時內」觸發，實際會晚幾十分鐘，
// 所以文案講「前後」，確切時間看畫面上的 Last Sync。
export const FETCH_SCHEDULE_LABEL = FETCH_SCHEDULE_TIMES.length > 0
  ? `每日 ${FETCH_SCHEDULE_TIMES.join('、')} 前後自動更新`
  : '尚未設定自動更新排程';
