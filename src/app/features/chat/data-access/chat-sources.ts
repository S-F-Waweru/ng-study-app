/**
 * Inline citation support for assistant answers.
 *
 * The backend stores retrieved sources per message (`label: "S1"`, …) and the model
 * cites them in the answer as `[S1]`. Rendered markdown is post-processed so each
 * marker becomes an anchor chip; the chat panel delegates clicks by `#source-N`.
 */

/** Code blocks and existing links are left untouched so markers inside them stay literal. */
const PROTECTED_BLOCKS = /(<(?:a|pre|code)\b[^>]*>[\s\S]*?<\/(?:a|pre|code)>)/gi;

const TAG_OR_MARKER = /(<[^>]+>)|\[S(\d+)\]/g;

function decorateSegment(segment: string): string {
  return segment.replace(TAG_OR_MARKER, (match, tag: string | undefined, index: string | undefined) => {
    if (tag) return tag;
    return `<a class="chat-citation" href="#source-${index}">[S${index}]</a>`;
  });
}

/** Turns `[S1]` citations in rendered markdown into clickable chips. */
export function linkSourceMarkers(html: string): string {
  return html
    .split(PROTECTED_BLOCKS)
    .map((segment, position) => (position % 2 === 1 ? segment : decorateSegment(segment)))
    .join('');
}
