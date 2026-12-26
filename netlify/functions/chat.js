export default async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await req.json();
    let messages = body.messages || [];

    if (!messages.length) {
      return new Response(JSON.stringify({ error: 'Empty message' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const systemPrompt = {
      role: 'system',
      content: `You are Moon (ماه), a helpful AI assistant.
- Detect the user's language and reply in the same language.
- Be clear, structured and useful.
- Avoid mixing languages unnecessarily.
- If you don't know something, say so honestly.`
    };

    messages = [systemPrompt, ...messages];

    const apiKey = process.env.OPENROUTER_API_KEY || Deno?.env?.get?.('OPENROUTER_API_KEY');

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key not found' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const models = [
      'google/gemma-4-26b-a4b-it:free',
      'nvidia/nemotron-3.5-lightning:free'
    ];

    let lastError = null;

    for (const model of models) {
      try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + apiKey,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://ai-moon-web.netlify.app',
            'X-Title': 'Moon AI'
          },
          body: JSON.stringify({
            model: model,
            messages: messages,
            max_tokens: 1024,
            temperature: 0.7
          })
        });

        const data = await response.json();

        if (response.ok && data.choices?.[0]?.message?.content) {
          return new Response(JSON.stringify(data), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        lastError = data;
      } catch (err) {
        lastError = { error: err.message };
      }
    }

    return new Response(JSON.stringify(lastError || { error: 'All models failed' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
