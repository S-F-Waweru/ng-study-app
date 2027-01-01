import { linkSourceMarkers } from './chat-sources';

describe('linkSourceMarkers', () => {
  it('leaves html without citations unchanged', () => {
    const html = '<p>No citations here.</p>';
    expect(linkSourceMarkers(html)).toBe(html);
  });

  it('turns [S1] markers into anchors bound to the source index', () => {
    const html = linkSourceMarkers('<p>Kubernetes services [S1] and ingress [S2].</p>');
    expect(html).toContain('<a class="chat-citation" href="#source-1">[S1]</a>');
    expect(html).toContain('<a class="chat-citation" href="#source-2">[S2]</a>');
  });

  it('does not decorate markers inside code blocks', () => {
    const html = linkSourceMarkers('<pre><code>printf("[S1]")</code></pre>');
    expect(html).not.toContain('chat-citation');
    expect(html).toContain('[S1]');
  });

  it('does not touch attributes that contain brackets', () => {
    const html = linkSourceMarkers('<a href="https://example.com/[S1]">docs</a>');
    expect(html).not.toContain('chat-citation');
  });

  it('ignores lowercase or malformed markers', () => {
    const html = '<p>[s1] [S] [Sx]</p>';
    expect(linkSourceMarkers(html)).toBe(html);
  });
});
