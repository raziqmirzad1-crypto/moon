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
      content: `You are Moon, a helpful AI assistant. Always reply in the same language the user used. Give only the final answer. Do not show your thinking process or reasoning steps.`
    };

    messages = [systemPrompt, ...messages];

    const apiKey = process.env.OPENROUTER_API_KEY || Deno?.env?.get?.('OPENROUTER_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key not found' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // فقط مدل پایدارتر
    const model = 'google/gemma-4-26b-a4b-it:free';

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
        max_tokens: 800,
        temperature: 0.7
      })
    });

    const data = await response.json();

    // فقط جواب نهایی را برگردان
    const content = data.choices?.[0]?.message?.content;

    if (response.ok && content) {
      return new Response(JSON.stringify({
        choices: [{ message: { content: content } }]
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'No valid response', details: data }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
