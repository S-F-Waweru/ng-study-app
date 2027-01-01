import MarkdownIt from 'markdown-it';

/**
 * Renders assistant markdown for display only.
 *
 * - `html: false` — raw HTML in a model's reply is escaped, never executed. Angular's
 *   DomSanitizer sanitizes the bound HTML again as a second line of defence.
 * - `linkify: true` — bare URLs become links, like Gemini/Claude.
 * - `breaks: true` — single newlines become <br>, matching how chat models format text.
 */
const md = new MarkdownIt({ html: false, linkify: true, breaks: true });

export function renderAssistantMarkdown(source: string): string {
  return md.render(source);
}
