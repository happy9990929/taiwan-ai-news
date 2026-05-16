import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `你是一位台灣科技媒體的 IG 小編，擅長把艱深的 AI 新聞改寫成讓一般人也看得懂、想分享的圖卡文案，語氣輕鬆但有深度，繁體中文，避免使用大陸用語。`;
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-2.5-flash';

function getOutputText(data: unknown): string {
  if (typeof data !== 'object' || data === null) return '';

  const response = data as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
        }>;
      };
    }>;
  };

  return response.candidates
    ?.flatMap(candidate => candidate.content?.parts ?? [])
    .map(part => part.text)
    .filter((text): text is string => typeof text === 'string')
    .join('\n') ?? '';
}

function getGeminiErrorMessage(data: unknown): string {
  const fallback = 'Gemini API 請求失敗';
  if (typeof data !== 'object' || data === null) return fallback;

  const error = (data as { error?: { code?: number | string; message?: string; status?: string } }).error;
  const code = String(error?.code ?? '');
  const status = error?.status ?? '';
  const message = error?.message ?? '';
  const reason = `${code} ${status} ${message}`.toLowerCase();

  if (reason.includes('api key not valid') || reason.includes('invalid') || reason.includes('permission_denied')) {
    return 'GEMINI_API_KEY 無效。請確認 .env.local 或 Vercel 環境變數中的 API Key 是否正確。';
  }

  if (reason.includes('quota') || reason.includes('resource_exhausted')) {
    return 'Gemini API 額度已用完或使用量受限。請到 Google AI Studio / Google Cloud 檢查額度、計費，或稍後再試。';
  }

  if (reason.includes('rate') || reason.includes('429')) {
    return 'Gemini API 請求太頻繁，稍後再試。';
  }

  return message || fallback;
}

function parseGeminiJson(raw: string): unknown {
  const json = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const match = json.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Gemini 回應不是 JSON 格式，請再試一次。');

  const candidate = match[0];
  try {
    return JSON.parse(candidate);
  } catch {
    const repaired = candidate
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/}\s*{/g, '},{')
      .replace(/]\s*"/g, '],"');

    try {
      return JSON.parse(repaired);
    } catch {
      throw new Error('Gemini 回傳的 JSON 格式不完整，請再生成一次。');
    }
  }
}

function isIGResult(value: unknown): value is {
  cards: unknown[];
  palette: unknown[];
  paletteNote: string;
} {
  if (typeof value !== 'object' || value === null) return false;
  const result = value as { cards?: unknown; palette?: unknown; paletteNote?: unknown };
  return Array.isArray(result.cards) && Array.isArray(result.palette) && typeof result.paletteNote === 'string';
}

function normalizeIGResult(value: unknown) {
  if (!isIGResult(value)) throw new Error('Gemini 回應缺少必要欄位，請再生成一次。');

  return {
    ...value,
    cards: value.cards.map((card, index) => {
      if (typeof card !== 'object' || card === null) return card;

      const item = card as {
        type?: string;
        label?: string;
        content?: string;
        headline?: string;
        bullets?: unknown;
      };

      if (item.type !== 'body') return item;

      const bullets = Array.isArray(item.bullets)
        ? item.bullets.filter((bullet): bullet is string => typeof bullet === 'string' && bullet.trim().length > 0)
        : [];

      if (item.headline && bullets.length > 0) {
        return { ...item, bullets: bullets.slice(0, 3) };
      }

      const lines = (item.content ?? '')
        .split(/\n+/)
        .map(line => line.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);

      return {
        ...item,
        label: item.label ?? `內文卡 ${index}`,
        headline: item.headline ?? lines[0] ?? '重點整理',
        bullets: (bullets.length > 0 ? bullets : lines.slice(1)).slice(0, 3),
      };
    }),
  };
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: '尚未設定 GEMINI_API_KEY' }, { status: 500 });
  }

  const { title, excerpt, source } = await req.json() as {
    title: string; excerpt?: string; source: string;
  };

  const userPrompt = `請根據以下新聞，產出 IG 圖卡文案，僅回傳 JSON，不要加 markdown 或其他文字。

新聞標題：${title}
新聞摘要：${excerpt || '（無摘要）'}
來源：${source}

回傳格式：
{
  "cards": [
    { "type": "title",   "label": "標題卡",   "content": "吸睛標題，15字內，加 emoji" },
    {
      "type": "body",
      "label": "內文卡 1",
      "headline": "大標，10-16字，點出這張卡的核心",
      "bullets": ["重點 1，18-28字", "重點 2，18-28字", "重點 3，18-28字"]
    },
    {
      "type": "body",
      "label": "內文卡 2",
      "headline": "大標，10-16字，給出影響或觀點",
      "bullets": ["重點 1，18-28字", "重點 2，18-28字", "重點 3，18-28字"]
    },
    {
      "type": "body",
      "label": "內文卡 3",
      "headline": "大標，10-16字，總結或提醒",
      "bullets": ["重點 1，18-28字", "重點 2，18-28字", "重點 3，18-28字"]
    },
    { "type": "hashtag", "label": "Hashtag",  "content": "8-12 個相關 hashtag，空格分隔" }
  ],
  "palette": ["#hex1", "#hex2", "#hex3"],
  "paletteNote": "一句話說明這個色系的感覺"
}

規則：
- 內文卡必須使用 headline + bullets，不要只用一整段 content。
- bullets 每張 3 點，口語但資訊密度高，適合直接放在 IG 圖卡上。
- title 卡和 hashtag 卡使用 content。`;

  try {
    const model = process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
    const res = await fetch(`${GEMINI_API_BASE_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 1500,
          responseMimeType: 'application/json',
        },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(getGeminiErrorMessage(data));
    }

    const raw = getOutputText(data);
    const result = normalizeIGResult(parseGeminiJson(raw));

    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
