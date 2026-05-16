export type SourceName = '科技新報' | 'iThome' | '數位時代' | 'Dcard' | 'AI郵報';

export interface Article {
  id: string;
  title: string;
  source: SourceName;
  url: string;
  published_at: string | null;
  likes_count: number;
  comments_count: number;
  score: number;
  excerpt: string | null;
  created_at: string;
  updated_at: string;
}

export interface FetchLog {
  id: string;
  fetched_at: string;
  articles_count: number;
  status: string;
  details?: Record<string, number | string>;
}

export interface ArticleInsert {
  title: string;
  source: SourceName;
  url: string;
  published_at: string | null;
  likes_count: number;
  comments_count: number;
  score: number;
  excerpt: string | null;
}
