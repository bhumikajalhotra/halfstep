import 'dotenv/config';
import { createApp } from './app.js';
import { getConfig } from './config.js';

const port = Number(process.env.PORT || 8787);
const app = createApp();

app.listen(port, () => {
  const cfg = getConfig();
  console.log(`\n  Halfstep tutor API → http://localhost:${port}`);
  console.log(`  model: ${cfg.model}  ·  key configured: ${Boolean(cfg.apiKey)}\n`);
});
