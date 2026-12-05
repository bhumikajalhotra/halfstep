export const getConfig = () => ({
  apiKey: (process.env.GEMINI_API_KEY || '').trim(),
  model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim(),
  fallbackModel: (process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.8-flash').trim(),
  stateSecret: (process.env.STATE_SECRET || 'dev-only-insecure-secret').trim(),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  maxMessageLength: Number(process.env.MAX_MESSAGE_LENGTH || 2000),
  timeoutMs: Number(process.env.AI_TIMEOUT_MS || 18000),
  nodeEnv: process.env.NODE_ENV || 'development',
});
