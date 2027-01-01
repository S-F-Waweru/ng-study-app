import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DocumentStore } from './document.store';
import { DocumentService } from './document.service';
import { Document, INDEX_POLL_INTERVAL_MS, INDEX_POLL_MAX_TRIES } from './document.model';

const scope = { scopeId: 'w1', scopeType: 'Workspace' } as const;

function documentWith(status: Document['indexStatus']): Document {
  return {
    id: 'd1',
    scopeId: 'w1',
    scopeType: 'Workspace',
    filename: 'a.pdf',
    createdAt: '',
    contentType: 'application/pdf',
    indexStatus: status,
    chunkCount: 0,
    pageCount: null,
    extractionError: null,
    indexedAt: null,
  };
}

describe('DocumentStore queue watch', () => {
  const setup = (documents: Document[]) => {
    const getByScope = vi.fn(() => of(documents));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DocumentService,
          useValue: { getByScope, upload: vi.fn(), delete: vi.fn(), getContentUrl: vi.fn() },
        },
      ],
    });
    return { store: TestBed.inject(DocumentStore), getByScope };
  };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does not poll when the panel is not watching', () => {
    const { store, getByScope } = setup([documentWith('Pending')]);

    store.loadByScope(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 10);

    expect(getByScope).toHaveBeenCalledTimes(1);
    expect(store.polling()).toBe(false);
  });

  it('stops polling as soon as the panel stops watching the queue', () => {
    const { store, getByScope } = setup([documentWith('Pending')]);

    store.beginWatching(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 3);
    const whileWatching = getByScope.mock.calls.length;
    expect(whileWatching).toBeGreaterThan(1);
    expect(store.polling()).toBe(true);

    store.endWatching();
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 30);

    expect(getByScope.mock.calls.length).toBe(whileWatching);
    expect(store.polling()).toBe(false);
  });

  it('re-entering the panel for the same scope does not re-fetch the list', () => {
    const { store, getByScope } = setup([documentWith('Indexed')]);

    store.beginWatching(scope);
    store.endWatching();
    store.beginWatching(scope);
    store.endWatching();
    store.beginWatching(scope);

    expect(getByScope).toHaveBeenCalledTimes(1);
  });

  it('stops polling once every document leaves the queue', () => {
    const responses = [[documentWith('Pending')], [documentWith('Indexed')]];
    const getByScope = vi.fn(() => of(responses.shift() ?? [documentWith('Indexed')]));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: DocumentService,
          useValue: { getByScope, upload: vi.fn(), delete: vi.fn(), getContentUrl: vi.fn() },
        },
      ],
    });
    const store = TestBed.inject(DocumentStore);

    store.beginWatching(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 5);

    expect(getByScope).toHaveBeenCalledTimes(2); // initial load + one poll
    expect(store.polling()).toBe(false);
    expect(store.documents()[0].indexStatus).toBe('Indexed');
  });

  it('never spends more than the documented number of polls', () => {
    const { store, getByScope } = setup([documentWith('Pending')]);

    store.beginWatching(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * (INDEX_POLL_MAX_TRIES + 20));

    expect(getByScope).toHaveBeenCalledTimes(INDEX_POLL_MAX_TRIES + 1);
  });

  it('resumes polling when the panel re-appears', () => {
    const { store, getByScope } = setup([documentWith('Pending')]);

    store.beginWatching(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS);
    store.endWatching(); // tab hidden
    const beforeShow = getByScope.mock.calls.length;

    store.beginWatching(scope); // tab visible again
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 2);

    expect(getByScope.mock.calls.length).toBeGreaterThan(beforeShow);
  });

  it('switches the watch to the new scope when the active scope changes mid-poll', () => {
    const { store, getByScope } = setup([documentWith('Pending')]);

    store.beginWatching(scope);
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS);

    const otherScope = { scopeId: 'w2', scopeType: 'Workspace' } as const;
    store.beginWatching(otherScope); // loads the new scope, must poll it too
    const afterSwitch = getByScope.mock.calls.length;
    vi.advanceTimersByTime(INDEX_POLL_INTERVAL_MS * 2);

    expect(getByScope.mock.calls.length).toBeGreaterThan(afterSwitch);
    expect(store.polling()).toBe(true);
  });
});
