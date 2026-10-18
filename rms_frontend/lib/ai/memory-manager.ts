import { OpenRouterMessage } from './openrouter-client';

/**
 * Memory Manager & Token Pruner
 * Preserves system instructions while sliding conversation history to avoid token bloat.
 */

const MAX_TURNS_VERBATIM = 6; // Last 6 messages preserved verbatim

export function pruneConversationMessages(
  systemInstruction: string,
  history: OpenRouterMessage[],
  incomingMessage: OpenRouterMessage
): OpenRouterMessage[] {
  // Always include system prompt at the top
  const systemMessage: OpenRouterMessage = {
    role: 'system',
    content: systemInstruction,
  };

  // Filter out any prior system messages from raw history
  const nonSystemHistory = history.filter((m) => m.role !== 'system');

  if (nonSystemHistory.length <= MAX_TURNS_VERBATIM) {
    return [systemMessage, ...nonSystemHistory, incomingMessage];
  }

  // Preserve the most recent turns
  const recentTurns = nonSystemHistory.slice(-MAX_TURNS_VERBATIM);
  
  // Compact older turns into a rolling context summary
  const olderTurns = nonSystemHistory.slice(0, -MAX_TURNS_VERBATIM);
  const olderSummaryItems: string[] = [];

  for (const turn of olderTurns) {
    if (typeof turn.content === 'string') {
      const snippet = turn.content.length > 80 ? turn.content.substring(0, 80) + '...' : turn.content;
      olderSummaryItems.push(`${turn.role}: ${snippet}`);
    }
  }

  const rollingSummaryMessage: OpenRouterMessage = {
    role: 'system',
    content: `[Previous Context Summary: ${olderSummaryItems.join(' | ')}]`,
  };

  return [systemMessage, rollingSummaryMessage, ...recentTurns, incomingMessage];
}
