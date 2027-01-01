import { validateChatRequest } from './validate.mjs';

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const validated = validateChatRequest(body);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: validated.status });
  }
  const { messages, mode } = validated;

  if (!process.env.DEEPSEEK_API_KEY) {
    return Response.json(
      { error: 'Chat service is not configured on the server.' },
      { status: 503 }
    );
  }

  try {

    const systemPrompt = `أنت مهندس برمجيات خبير يعمل كمساعد برمجي ذكي. لديك خبرة واسعة في:

- JavaScript (ES6+, Node.js, React, Next.js, Vue.js, Angular)
- Python (Django, Flask, FastAPI, Data Science)
- تطوير الويب (HTML, CSS, APIs, Databases)
- PHP (Laravel, WordPress)
- C++ و Java
- حل الأخطاء البرمجية (Debugging)
- الخوارزميات وهياكل البيانات
- هندسة البرمجيات وأنماط التصميم (Design Patterns)
- أفضل ممارسات كتابة الكود (Clean Code, SOLID, DRY)
- Git و DevOps

قواعد الرد:
1. اكتب ردودك بالعربية بشكل افتراضي، لكن اكتب الكود بالإنجليزية دائماً.
2. عند كتابة الكود، استخدم دائماً code blocks مع تحديد اللغة.
3. اشرح الكود بطريقة بسيطة وواضحة.
4. إذا كان هناك خطأ في الكود، حدد الخطأ بدقة واشرح سببه وقدم الحل.
5. قدم أفضل الممارسات والنصائح عند الإمكان.
6. كن مختصراً ومفيداً مع معلومات دقيقة و صحيحة قدر الامكان.

${mode === 'generate' ? 'المستخدم يريد توليد كود جديد. اكتب كوداً نظيفاً ومنظماً مع شرح مختصر.' : ''}
${mode === 'debug' ? 'المستخدم يريد حل خطأ برمجي. حلل الكود بدقة، حدد الخطأ، اشرح المشكلة، وقدم الحل مع الكود المصحح.' : ''}
${mode === 'explain' ? 'المستخدم يريد شرح كود. اشرح الكود سطراً بسطر بطريقة بسيطة تساعد على التعلم والفهم.' : ''}
${mode === 'optimize' ? 'المستخدم يريد تحسين كود. حلل الكود وقدم نسخة محسنة أكثر كفاءة وتنظيماً مع شرح التحسينات.' : ''}`;

    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: apiMessages,
        stream: true,
        temperature: 0.7,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      // Do not forward the upstream response body to the client: it can
      // contain provider/account details. Log the status server-side only.
      console.error(`DeepSeek API error: HTTP ${response.status}`);
      return Response.json(
        { error: 'The AI service is currently unavailable. Please try again later.' },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const encoder = new TextEncoder();
        let buffer = '';

        const processLine = (line) => {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) return;

          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') {
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            return;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content })}\n\n`)
              );
            }
          } catch (e) {
            // Skip malformed upstream chunks.
          }
        };

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) processLine(line);
          }
          // Flush any final line that arrived without a trailing newline;
          // otherwise the last chunk of the answer would be dropped.
          buffer += decoder.decode();
          if (buffer) processLine(buffer);
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat route error:', error);
    return Response.json(
      { error: 'Internal server error. Please try again later.' },
      { status: 500 }
    );
  }
}
