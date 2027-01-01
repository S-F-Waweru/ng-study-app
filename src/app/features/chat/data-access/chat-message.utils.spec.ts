import { splitAssistantContent } from './chat-message.utils';

// Built from escapes so the literals survive any HTML-like processing of this source file.
const OPEN = '\u003cthink\u003e';
const CLOSE = '\u003c/think\u003e';
const OPEN_THINKING = '\u003cthinking\u003e';
const CLOSE_THINKING = '\u003c/thinking\u003e';

describe('splitAssistantContent', () => {
  it('returns plain content unchanged when there is no thinking markup', () => {
    expect(splitAssistantContent('Just an answer.')).toEqual({
      thinking: null,
      answer: 'Just an answer.',
    });
  });

  it('splits a closed think block from the answer', () => {
    const content = `${OPEN}Because 2+2=4.${CLOSE}\n\n2+2 equals 4.`;
    expect(splitAssistantContent(content)).toEqual({
      thinking: 'Because 2+2=4.',
      answer: '2+2 equals 4.',
    });
  });

  it('treats an unterminated think opener as thinking (truncated reply)', () => {
    const content = `${OPEN}Reasoning in progress`;
    expect(splitAssistantContent(content)).toEqual({
      thinking: 'Reasoning in progress',
      answer: '',
    });
  });

  it('joins multiple think blocks and removes them from the answer', () => {
    const content = `${OPEN}first${CLOSE}\n\nMid\n\n${OPEN}second${CLOSE}\n\nDone`;
    expect(splitAssistantContent(content)).toEqual({
      thinking: 'first\n\nsecond',
      answer: 'Mid\n\nDone',
    });
  });

  it('is case-insensitive and accepts the thinking tag name', () => {
    const content = `${OPEN_THINKING.toUpperCase()}aware${CLOSE_THINKING.toUpperCase()}ok`;
    expect(splitAssistantContent(content)).toEqual({ thinking: 'aware', answer: 'ok' });
  });

  it('ignores an empty think block', () => {
    const content = `${OPEN}\n\n${CLOSE}The answer.`;
    expect(splitAssistantContent(content)).toEqual({ thinking: null, answer: 'The answer.' });
  });

  it('handles Ollama legacy Thinking... / ...done thinking. markers', () => {
    const content = 'Thinking...\nbecause reasons\n...done thinking.\n\nThe answer is 4.';
    expect(splitAssistantContent(content)).toEqual({
      thinking: 'because reasons',
      answer: 'The answer is 4.',
    });
  });

  it('keeps the answer empty when only thinking was emitted', () => {
    const content = `${OPEN}only thoughts${CLOSE}`;
    expect(splitAssistantContent(content)).toEqual({ thinking: 'only thoughts', answer: '' });
  });
});
