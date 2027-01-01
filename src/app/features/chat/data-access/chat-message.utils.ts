export interface AssistantContentParts {
  /** Chain-of-thought text extracted from the message, or null when the model emitted none. */
  thinking: string | null;
  /** The actual reply, with any thinking segments removed. */
  answer: string;
}

/**
 * The backend chat contract has no dedicated thinking field (PROJECT_SPECIFICATION §3.2),
 * so reasoning models inline their chain-of-thought in `content`. Recognised formats:
 *
 * - "think" tags (opening/closing, possibly unterminated) — DeepSeek-R1, QwQ, Qwen3 and most OpenAI-compatible reasoners.
 * - Ollama's legacy `Thinking...` / `...done thinking.` markers.
 *
 * Matching is case-insensitive. An unterminated think opener (truncated reply) treats
 * the remainder as thinking. Pure display helper — the stored content is never modified.
 */
const THINK_TAG = /<\s*think(?:ing)?\s*>([\s\S]*?)(?:<\s*\/\s*think(?:ing)?\s*>|$)/gi;
const OLLAMA_MARKERS = /Thinking\.\.\.\r?\n([\s\S]*?)\r?\n\.\.\.done thinking\.?/i;

export function splitAssistantContent(content: string): AssistantContentParts {
  let thinking = '';
  let answer = content ?? '';

  const ollama = OLLAMA_MARKERS.exec(answer);
  if (ollama) {
    thinking = ollama[1].trim();
    answer = answer.replace(OLLAMA_MARKERS, '');
  }

  let removedTag = false;
  answer = answer.replace(THINK_TAG, (_match, inner: string) => {
    removedTag = true;
    const segment = inner.trim();
    if (segment) thinking = thinking ? `${thinking}\n\n${segment}` : segment;
    return '';
  });

  if (ollama || removedTag) {
    // removals can leave 3+ consecutive newlines behind — render as a single blank line
    answer = answer.replace(/\n{3,}/g, '\n\n');
  }

  return { thinking: thinking.trim() || null, answer: answer.trim() };
}
