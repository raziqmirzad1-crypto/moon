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
      content: 'You are Moon. Reply only with the final answer in the user language. Never show thinking or reasoning.'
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
      'google/gemma-4-31b-it:free'
    ];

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
            model,
            messages,
            max_tokens: 600,
            temperature: 0.5
          })
        });

        const data = await response.json();
        let content = data.choices?.[0]?.message?.content;

        if (content && typeof content === 'string' && content.trim().length > 10) {
          // اگر متن شبیه تفکر بود، رد کن
          if (!content.includes('thinking process') && !content.includes('Analyze User Input')) {
            return new Response(JSON.stringify({
              choices: [{ message: { content: content.trim() } }]
            }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
      } catch (e) {}
    }

    return new Response(JSON.stringify({
      error: 'مدل‌های رایگان الان مشغول هستند. لطفاً کمی بعد دوباره امتحان کنید.'
    }), {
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
