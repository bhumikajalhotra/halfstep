import 'dotenv/config';
import { createApp } from '../src/app.js';

// Vercel serverless entry point. The Gemini key never leaves this process.
const app = createApp();

export default app;
