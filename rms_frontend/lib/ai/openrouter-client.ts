/**
 * OpenRouter Multi-Model Cascade Client
 * Implements resilient multi-model failover prioritizing free-tier models.
 */

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | Array<{
    type: 'text' | 'image_url';
    text?: string;
    image_url?: { url: string };
  }>;
  name?: string;
  tool_call_id?: string;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: {
      name: string;
      arguments: string;
    };
  }>;
}

export interface OpenRouterTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
}

export interface ChatCompletionOptions {
  messages: OpenRouterMessage[];
  tools?: OpenRouterTool[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  preferredModel?: string;
  isVision?: boolean;
}

// Model Cascade: OpenRouter's official dynamic free router + specific fallbacks
export const MODEL_CASCADE = {
  // Primary: OpenRouter official dynamic free router (Zero cost, auto-load balancing across free models)
  PRIMARY_FREE: 'openrouter/free',
  // Specific free fallbacks
  FALLBACK_GEMMA: 'google/gemma-4-26b-a4b-it:free',
  FALLBACK_NEMOTRON: 'nvidia/nemotron-3-super-120b-a12b:free',
  FALLBACK_LIQUID: 'liquid/lfm-2.5-2.6b:free',
  // Emergency ultra-budget fallback (~$0.14 per 1M tokens)
  BUDGET_FALLBACK: 'deepseek/deepseek-chat',
};

const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export async function callOpenRouter(options: ChatCompletionOptions): Promise<any> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured in environment variables.');
  }

  const siteUrl = process.env.OPENROUTER_SITE_URL || 'http://localhost:3000';
  const siteName = process.env.OPENROUTER_SITE_NAME || 'RMS-Retail-Copilot';

  // Determine candidate models based on cascade order
  const candidateModels: string[] = [];
  if (options.preferredModel) {
    candidateModels.push(options.preferredModel);
  }

  candidateModels.push(MODEL_CASCADE.PRIMARY_FREE);
  candidateModels.push(MODEL_CASCADE.FALLBACK_GEMMA);
  candidateModels.push(MODEL_CASCADE.FALLBACK_LIQUID);
  candidateModels.push(MODEL_CASCADE.BUDGET_FALLBACK);

  const uniqueModels = Array.from(new Set(candidateModels));
  let lastError: any = null;
  let skipAllFree = false;

  for (const model of uniqueModels) {
    if (skipAllFree && model.includes(':free')) {
      continue;
    }

    try {
      const headers: Record<string, string> = {
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': siteUrl,
        'X-Title': siteName,
        'Content-Type': 'application/json',
      };

      const payload: Record<string, any> = {
        model,
        messages: options.messages,
        temperature: options.temperature ?? 0.2,
      };

      if (options.tools && options.tools.length > 0) {
        payload.tools = options.tools;
        payload.tool_choice = 'auto';
      }

      if (options.max_tokens) {
        payload.max_tokens = options.max_tokens;
      }

      if (options.stream) {
        payload.stream = true;
        const response = await fetch(OPENROUTER_ENDPOINT, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorText = await response.text();
          if (errorText.includes('free-models-per-day')) {
            skipAllFree = true;
          }
          throw new Error(`OpenRouter HTTP ${response.status} (${model}): ${errorText}`);
        }

        return response; // Return streaming response
      }

      const response = await fetch(OPENROUTER_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        if (errorText.includes('free-models-per-day')) {
          skipAllFree = true;
        }
        if (response.status === 429 || response.status === 503 || response.status === 404) {
          console.warn(`[OpenRouter Cascade] Model ${model} returned ${response.status}. Trying next fallback...`);
          lastError = new Error(`Model ${model} unavailable (${response.status}): ${errorText}`);
          continue;
        }
        throw new Error(`OpenRouter error (${model}): ${errorText}`);
      }

      const json = await response.json();
      return {
        ...json,
        _resolvedModel: model,
      };
    } catch (err: any) {
      console.warn(`[OpenRouter Cascade] Failure on model ${model}:`, err.message);
      lastError = err;
    }
  }

  throw new Error(`All OpenRouter cascade models exhausted. Last error: ${lastError?.message || 'Unknown'}`);
}
