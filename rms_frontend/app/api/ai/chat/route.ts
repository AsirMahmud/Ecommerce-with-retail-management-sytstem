import { NextRequest } from 'next/server';
import { callOpenRouter, OpenRouterMessage } from '@/lib/ai/openrouter-client';
import { RMS_TOOLS } from '@/lib/ai/tools/registry';
import { executeToolCall } from '@/lib/ai/tools/executor';
import { searchKnowledgeBase } from '@/lib/ai/rag/local-retriever';
import { buildSystemPrompt } from '@/lib/ai/prompts/system-prompt';
import { pruneConversationMessages } from '@/lib/ai/memory-manager';
import { executeAutonomousFallback } from '@/lib/ai/autonomous-fallback';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { message, history = [], activeRoute = '/', image } = body;

    if (!message && !image) {
      return new Response(JSON.stringify({ error: 'Message or image is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Extract authorization bearer token from incoming request headers, cookies, or internal service token
    const authHeader = req.headers.get('authorization') || '';
    let authToken = authHeader.replace(/^Bearer\s+/i, '');
    if (!authToken) {
      authToken = req.cookies.get('token')?.value || '';
    }
    if (!authToken) {
      authToken = process.env.INTERNAL_SERVICE_KEY || process.env.INTERNAL_API_TOKEN || 'torongo-rms-internal-service-secret-2026-key';
    }

    // 1. Perform local RAG retrieval for relevant store policies
    const ragResults = searchKnowledgeBase(message || '');
    const ragContext = ragResults.map((r) => r.content).join('\n\n');

    // 2. Build system prompt
    const systemPrompt = buildSystemPrompt(activeRoute, ragContext);

    // 3. Format incoming user message (supports text + image)
    let userContent: any = message || '';
    if (image) {
      userContent = [
        { type: 'text', text: message || 'Analyze this image and assist me with it.' },
        { type: 'image_url', image_url: { url: image } },
      ];
    }

    const incomingUserMsg: OpenRouterMessage = {
      role: 'user',
      content: userContent,
    };

    // 4. Prune conversation window
    const messages = pruneConversationMessages(systemPrompt, history, incomingUserMsg);

    // Create readable stream for Server-Sent Events (SSE)
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: any) => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        };

        try {
          sendEvent('status', { status: 'thinking' });

          // Call OpenRouter with Tools
          let response = await callOpenRouter({
            messages,
            tools: RMS_TOOLS,
            temperature: 0.2,
            isVision: !!image,
          });

          let choice = response.choices?.[0];
          let assistantMsg = choice?.message;

          // Tool Execution Loop
          if (assistantMsg?.tool_calls && assistantMsg.tool_calls.length > 0) {
            // Append assistant tool call request once
            messages.push({
              role: 'assistant',
              content: assistantMsg.content || '',
              tool_calls: assistantMsg.tool_calls,
            });

            let lastToolOutput: any = null;
            for (const toolCall of assistantMsg.tool_calls) {
              const toolName = toolCall.function.name;
              let toolArgs: any = {};
              try {
                toolArgs = JSON.parse(toolCall.function.arguments);
              } catch (e) {
                toolArgs = {};
              }

              sendEvent('status', { status: 'executing_tool', tool: toolName, args: toolArgs });

              // Execute tool against Django backend
              const toolOutput = await executeToolCall(toolName, toolArgs, authToken);
              lastToolOutput = toolOutput;

              // If tool emitted a UI Action (e.g. Navigation or Draft Card), stream it to client
              if (toolOutput.ui_action) {
                sendEvent('ui_action', toolOutput.ui_action);
              }

              messages.push({
                role: 'tool',
                name: toolName,
                tool_call_id: toolCall.id,
                content: JSON.stringify(toolOutput.result),
              });
            }

            // Request final completion from LLM with tool outputs
            sendEvent('status', { status: 'synthesizing' });
            let streamedTokens = 0;
            try {
              const finalStreamResponse = await callOpenRouter({
                messages,
                stream: true,
              });

              // Stream final text tokens
              const reader = finalStreamResponse.body?.getReader();
              if (reader) {
                const decoder = new TextDecoder();
                let buffer = '';
                let accumulated = '';
                let hasHitToolMarker = false;

                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;

                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split('\n');
                  buffer = lines.pop() || '';

                  for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data: ') && trimmed !== 'data: [DONE]') {
                      try {
                        const json = JSON.parse(trimmed.slice(6));
                        let delta = json.choices?.[0]?.delta?.content || json.choices?.[0]?.delta?.text || '';
                        if (delta && !hasHitToolMarker) {
                          accumulated += delta;
                          if (
                            accumulated.includes('!function') ||
                            accumulated.includes('function_call') ||
                            accumulated.includes('<tool_call>') ||
                            accumulated.includes('<tool_call_start>') ||
                            accumulated.includes('<tool')
                          ) {
                            hasHitToolMarker = true;
                            break;
                          }
                          streamedTokens++;
                          sendEvent('token', { text: delta });
                        }
                      } catch (e) {
                        // ignore parse errors on partial chunks
                      }
                    }
                  }
                  if (hasHitToolMarker) break;
                }
              }
            } catch (synthErr: any) {
              console.warn('[ChatAPI] Synthesis stream error:', synthErr.message);
            }

            // If no tokens were streamed, provide rich default guidance
            if (streamedTokens === 0) {
              let defaultText = lastToolOutput?.result?.message;
              if (!defaultText) {
                if (lastToolOutput?.ui_action?.type === 'EXPENSE_DRAFT_CARD') {
                  defaultText = 'Here is the interactive expense card! You can enter the amount and pick your category and payment method from the dropdown menus below, then click **Confirm & Record Expense**.';
                } else if (lastToolOutput?.ui_action?.type === 'DRAFT_CARD') {
                  defaultText = 'Here is the interactive product draft card! Please review the details below and click confirm when ready.';
                } else {
                  defaultText = 'Operation completed successfully.';
                }
              }
              sendEvent('token', { text: defaultText });
            }
          } else {
            // Direct message without tool calls
            const directText = assistantMsg?.content || 'How can I assist you with RawStitch RMS today?';
            sendEvent('token', { text: directText });
          }

          sendEvent('done', { status: 'complete' });
          controller.close();
        } catch (err: any) {
          console.warn('[ChatAPI] LLM Cascade unavailable or rate-limited. Activating Autonomous Fallback Engine:', err.message);
          try {
            sendEvent('status', { status: 'executing_tool', tool: 'autonomous_analytics' });
            const fallbackResult = await executeAutonomousFallback(message, authToken);
            if (fallbackResult.ui_action) {
              sendEvent('ui_action', fallbackResult.ui_action);
            }
            // Stream tokens smoothly to client
            const words = fallbackResult.markdown.split(' ');
            for (let i = 0; i < words.length; i++) {
              sendEvent('token', { text: (i === 0 ? '' : ' ') + words[i] });
            }
            sendEvent('done', { status: 'complete' });
          } catch (fallbackErr: any) {
            console.error('[ChatAPI] Fallback error:', fallbackErr);
            sendEvent('error', { message: fallbackErr.message || err.message });
          }
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (err: any) {
    console.error('[ChatAPI Route] Uncaught Error:', err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
