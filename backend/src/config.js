const parseKeys = () =>
  (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);

export const getConfig = () => ({
  apiKey: (process.env.GEMINI_API_KEY || '').trim(),
  apiKeys: parseKeys(),
  model: (process.env.GEMINI_MODEL || 'gemini-3.7-flash').trim(),
  fallbackModels: (
    process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.8-flash,gemini-3.5-flash,gemini-3.6-flash,gemini-3.1-flash-lite'
  )
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean),
  stateSecret: (process.env.STATE_SECRET || 'dev-only-insecure-secret').trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  maxMessageLength: Number(process.env.MAX_MESSAGE_LENGTH || 2000),
  timeoutMs: Number(process.env.AI_TIMEOUT_MS || 18000),
  nodeEnv: process.env.NODE_ENV || 'development',
});
