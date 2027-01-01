import { describe, expect, it } from 'vitest';
import { AI_PRESETS, presetFor } from './ai-presets';

describe('presetFor', () => {
  it('recognises every preset from its saved URL', () => {
    for (const p of AI_PRESETS) expect(presetFor(p.provider, p.baseUrl)).toBe(p.id);
  });

  it('treats any Ollama address as Ollama and unknown or broken URLs as custom', () => {
    expect(presetFor('Ollama', 'http://172.20.240.1:11434')).toBe('ollama');
    expect(presetFor('OpenAiCompatible', 'http://localhost:1234')).toBe('custom');
    expect(presetFor('OpenAiCompatible', 'nonsense')).toBe('custom');
  });
});
