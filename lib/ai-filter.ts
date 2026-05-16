const AI_KEYWORDS = [
  // 英文
  'AI', 'A.I.', 'artificial intelligence',
  'ChatGPT', 'GPT-', 'GPT4', 'GPT3',
  'LLM', 'large language model',
  'machine learning', 'deep learning',
  'neural network', 'transformer',
  'OpenAI', 'Anthropic', 'Claude',
  'Gemini', 'Grok', 'Llama', 'Mistral',
  'Copilot', 'Midjourney', 'Stable Diffusion',
  'generative AI', 'Gen AI',
  'RAG', 'fine-tuning', 'fine tuning',
  'diffusion model', 'foundation model',
  'multimodal', 'text-to-image', 'text-to-video',
  // 中文
  '人工智慧', '人工智能',
  '機器學習', '深度學習',
  '神經網路', '語言模型',
  '生成式', '大模型',
  '自然語言', '影像生成',
  '智慧助理', '聊天機器人',
  '自動駕駛', '智能',
];

export function isAIRelated(text: string): boolean {
  const lower = text.toLowerCase();
  return AI_KEYWORDS.some(kw => lower.includes(kw.toLowerCase()));
}
