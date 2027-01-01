/**
 * Delays saves until typing pauses, without ever dropping one: switching to another item
 * saves the previous one straight away, and flush() covers leaving the screen.
 */
export class Autosave<T extends { id: string }> {
  private pending: T | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly save: (draft: T) => void,
    private readonly delayMs = 800,
  ) {}

  queue(draft: T): void {
    if (this.pending && this.pending.id !== draft.id) this.flush();
    this.pending = draft;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), this.delayMs);
  }

  flush(): void {
    clearTimeout(this.timer);
    const draft = this.pending;
    this.pending = null;
    if (draft) this.save(draft);
  }

  /** Forget unsaved changes, e.g. because the item was deleted. */
  discard(): void {
    clearTimeout(this.timer);
    this.pending = null;
  }
}
