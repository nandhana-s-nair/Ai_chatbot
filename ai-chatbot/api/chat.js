// Server-side function: the Groq API key stays here and never reaches the browser.
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY is not set on the server' });

  const input = req.body && req.body.messages;
  const valid = Array.isArray(input) && input.length > 0 && input.length <= 12 &&
    input.every((m) => m && ['user', 'assistant'].includes(m.role) &&
      typeof m.content === 'string' && m.content.length <= 8000);
  if (!valid) return res.status(400).json({ error: 'Invalid or too long message. Try Clear.' });

  try {
    const groq = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_completion_tokens: 1500,
        reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'You are a helpful, concise assistant. Reply in plain text without Markdown.' },
          ...input.map(({ role, content }) => ({ role, content })),
        ],
      }),
    });
    const data = await groq.json();
    if (!groq.ok) {
      console.error(data);
      const msg = groq.status === 429 ? 'Rate limit reached. Wait a minute and retry.' : 'Groq request failed. Check the server logs.';
      return res.status(groq.status === 429 ? 429 : 502).json({ error: msg });
    }
    res.status(200).json({ reply: data.choices?.[0]?.message?.content || 'No reply, please try again.' });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'Could not reach Groq' });
  }
};
