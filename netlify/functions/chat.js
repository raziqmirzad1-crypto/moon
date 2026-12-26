export default async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await req.json();
    const messages = body.messages || [];

    if (!messages.length) {
      return new Response(JSON.stringify({ error: 'Empty message' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const apiKey = process.env.OPENROUTER_API_KEY || Deno?.env?.get?.('OPENROUTER_API_KEY');

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key not found in environment' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // لیست مدل‌های رایگان (به ترتیب اولویت)
    const models = [
      'google/gemma-4-26b-a4b-it:free',
      'google/gemma-4-31b-it:free',
      'nvidia/nemotron-3.5-lightning:free',
      'z-ai/glm-5.3:free',
      'liquid/lfm-3-1.7b:free'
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
            messages: messages
          })
        });

        const data = await response.json();

        // اگر موفق بود، پاسخ را برگردان
        if (response.ok && data.choices?.[0]?.message?.content) {
          return new Response(JSON.stringify(data), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        // اگر خطا بود، مدل بعدی را امتحان کن
        lastError = data;
      } catch (err) {
        lastError = { error: err.message };
      }
    }

    // اگر همه مدل‌ها شکست خوردند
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
