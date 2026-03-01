import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;
const OLLAMA_URL = 'http://localhost:11434';

app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req, res) => {
  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });

    if (!ollamaRes.ok) {
      return res.status(ollamaRes.status).json({ error: 'Ollama returned an error.' });
    }

    const data = await ollamaRes.json();

    if (data.message?.content) {
      data.message.content = data.message.content
        .replace(/<think>[\s\S]*?<\/think>/g, '')
        .trim();
    }

    res.json(data);
  } catch {
    res.status(502).json({ error: 'Could not connect to Ollama. Make sure it\'s running (`ollama serve`).' });
  }
});

app.get('/api/health', async (_req, res) => {
  try {
    const ollamaRes = await fetch(`${OLLAMA_URL}/api/tags`);
    const data = await ollamaRes.json();
    res.json({
      server: true,
      ollama: true,
      models: data.models?.map((m) => m.name) || [],
    });
  } catch {
    res.json({ server: true, ollama: false, models: [] });
  }
});

app.listen(PORT, () => {
  console.log(`MindForge server running on http://localhost:${PORT}`);
});
