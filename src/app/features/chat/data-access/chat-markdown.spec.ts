import { renderAssistantMarkdown } from './chat-markdown';

const LT = '\u003c';

describe('renderAssistantMarkdown', () => {
  it('escapes raw html instead of rendering it', () => {
    const html = renderAssistantMarkdown(`${LT}script>alert(1)${LT}/script>`);
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain(`${LT}script>`);
  });

  it('renders markdown emphasis and inline code', () => {
    const html = renderAssistantMarkdown('This is **bold** and `inline code`.');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<code>inline code</code>');
  });

  it('renders fenced code blocks', () => {
    const html = renderAssistantMarkdown('```ts\nconst x = 1;\n```');
    expect(html).toContain('<pre>');
    expect(html).toContain('<code');
    expect(html).toContain('const x = 1;');
  });

  it('converts single newlines to line breaks', () => {
    const html = renderAssistantMarkdown('line one\nline two');
    expect(html).toContain('<br>');
  });

  it('linkifies bare urls', () => {
    const html = renderAssistantMarkdown('See https://example.com for details.');
    expect(html).toContain('href="https://example.com"');
  });

  it('renders bullet lists', () => {
    const html = renderAssistantMarkdown('- one\n- two');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>one</li>');
    expect(html).toContain('<li>two</li>');
  });

  it('returns empty output for empty input', () => {
    expect(renderAssistantMarkdown('')).toBe('');
  });
});
