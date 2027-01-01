import { Autosave } from './autosave';

describe('Autosave', () => {
  let saved: { id: string; text: string }[];
  let autosave: Autosave<{ id: string; text: string }>;

  beforeEach(() => {
    vi.useFakeTimers();
    saved = [];
    autosave = new Autosave((draft) => saved.push(draft), 800);
  });
  afterEach(() => vi.useRealTimers());

  it('saves only the latest draft once typing pauses', () => {
    autosave.queue({ id: 'a', text: '1' });
    vi.advanceTimersByTime(500);
    autosave.queue({ id: 'a', text: '12' });
    vi.advanceTimersByTime(799);
    expect(saved).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(saved).toEqual([{ id: 'a', text: '12' }]);
  });

  it('keeps the first item when another is edited before the pause', () => {
    autosave.queue({ id: 'a', text: 'A' });
    autosave.queue({ id: 'b', text: 'B' });
    vi.runAllTimers();
    expect(saved).toEqual([{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }]);
  });

  it('flushes once and can be discarded', () => {
    autosave.queue({ id: 'a', text: 'A' });
    autosave.flush();
    autosave.queue({ id: 'b', text: 'B' });
    autosave.discard();
    vi.runAllTimers();
    expect(saved).toEqual([{ id: 'a', text: 'A' }]);
  });
});
