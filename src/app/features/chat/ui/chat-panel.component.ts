import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
  afterRenderEffect,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { SketchBorderDirective } from '@spartan-ng/helm/utils';
import {
  ArrowDown,
  ArrowUp,
  Brain,
  ChevronRight,
  Copy,
  FileText,
  History,
  LucideAngularModule,
  MessageSquare,
  Sparkles,
  SquarePen,
  TriangleAlert,
  X,
} from 'lucide-angular';
import { toast } from '@spartan-ng/brain/sonner';
import { ChatStore } from '../data-access/chat.store';
import { ChatMessage, ChatSession, RetrievedSource } from '../data-access/chat.model';
import { splitAssistantContent } from '../data-access/chat-message.utils';
import { renderAssistantMarkdown } from '../data-access/chat-markdown';
import { linkSourceMarkers } from '../data-access/chat-sources';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';
import { DocumentService } from '../../document/data-access/document.service';

/** A message prepared for rendering: thinking split out and the answer converted to markdown HTML. */
interface RenderedMessage {
  message: ChatMessage;
  thinking: string | null;
  html: string | null;
  unavailable: boolean;
}

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [HlmButtonImports, LucideAngularModule, SketchBorderDirective],
  template: `
    <div class="relative flex h-full min-h-0 flex-col bg-background/70">
      <!-- header: conversation title, history picker, new chat -->
      <header
        class="flex items-center gap-1 border-b border-border px-2 py-1.5 rule-notebook"
        appSketchBorder="underline"
        [sketchStrokeWidth]="1.6"
        [sketchRoughness]="0.8"
      >
        <p class="min-w-0 flex-1 truncate px-1.5 text-sm font-medium text-foreground" [title]="activeTitle()">
          {{ activeTitle() }}
        </p>
        @if (store.scopeSummary(); as summary) {
          @if (summary.resolvedChunks === 0) {
            <span
              class="hidden shrink-0 rounded-full border border-warning/40 bg-warning-surface px-2 py-0.5 text-[0.68rem] font-medium text-warning sm:inline-flex"
              [title]="summary.declaredTargets + ' target(s), ' + summary.resolvedChunks + ' indexed chunk(s) in scope'"
            >
              Nothing to read
            </span>
          } @else {
            <span
              class="hidden shrink-0 rounded-full border border-secondary-foreground/25 px-2 py-0.5 text-[0.68rem] font-medium text-muted-foreground sm:inline-flex"
              [title]="summary.declaredTargets + ' target(s), ' + summary.resolvedChunks + ' indexed chunk(s) in scope'"
            >
              {{ summary.resolvedChunks }} {{ summary.resolvedChunks === 1 ? 'piece' : 'pieces' }}
            </span>
          }
        }
        <div class="relative">
          <button
            hlmBtn
            variant="ghost"
            size="icon-sm"
            type="button"
            (click)="historyOpen.set(!historyOpen())"
            aria-label="Conversation history"
            title="Conversation history"
          >
            <lucide-icon [img]="History" class="h-4 w-4" />
          </button>
          @if (historyOpen()) {
            <div class="fixed inset-0 z-20" (click)="historyOpen.set(false)" aria-hidden="true"></div>
            <div
              class="absolute right-0 top-full z-30 mt-1 w-72 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground"
              appSketchBorder
            >
              <p class="border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Conversations
              </p>
              <ul class="max-h-72 overflow-y-auto p-1">
                @for (session of store.sessions(); track session.id) {
                  <li>
                    <button
                      type="button"
                      class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted"
                      [class.bg-muted]="session.id === store.session()?.id"
                      (click)="chooseSession(session)"
                    >
                      <lucide-icon [img]="MessageSquare" class="h-3.5 w-3.5 shrink-0" />
                      <span class="min-w-0 flex-1 truncate">{{ sessionLabel(session) }}</span>
                      @if (session.id === store.session()?.id) {
                        <span class="shrink-0 text-[10px] font-medium uppercase tracking-wide text-primary">
                          Active
                        </span>
                      }
                    </button>
                  </li>
                } @empty {
                  <li class="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</li>
                }
              </ul>
            </div>
          }
        </div>
        <button
          hlmBtn
          variant="ghost"
          size="icon-sm"
          type="button"
          (click)="startNew()"
          [disabled]="store.sending()"
          aria-label="New chat"
          title="New chat"
        >
          <lucide-icon [img]="SquarePen" class="h-4 w-4" />
        </button>
      </header>

      <!-- messages -->
      <div class="relative min-h-0 flex-1">
        <div #scrollArea class="h-full overflow-y-auto" (scroll)="onScroll($event)">
          <div class="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-6 paper-ruled px-4 py-6">
            @if (store.loadingHistory()) {
              <div class="flex flex-1 items-center justify-center">
                <p class="animate-pulse text-sm text-muted-foreground">Loading conversation…</p>
              </div>
            } @else if (!store.session()) {
              <div class="flex flex-1 items-center justify-center">
                <p class="text-sm text-muted-foreground">No conversation yet.</p>
              </div>
            } @else if (store.messages().length === 0 && !store.sending()) {
              <!-- empty state, Gemini/Claude style -->
              <div class="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
                <div
                  class="flex h-11 w-11 items-center justify-center rounded-full border border-accent-foreground/30 bg-marker-yellow/55 text-accent-foreground"
                >
                  <lucide-icon [img]="Sparkles" class="h-5 w-5" />
                </div>
                <div>
                  <p class="text-base font-medium text-foreground">How can I help you study?</p>
                  <p class="mt-1 text-sm text-muted-foreground">
                    Ask about the notes, documents and scribbles in this workspace.
                  </p>
                </div>
                <div class="mt-2 flex flex-wrap justify-center gap-2">
                  @for (suggestion of suggestions; track suggestion) {
                    <button
                      type="button"
                      class="rounded-full border border-accent-foreground/30 bg-marker-yellow/35 px-3 py-1.5 text-[0.8rem] font-medium text-accent-foreground transition-colors hover:bg-marker-yellow/60 hover:text-accent-foreground"
                      appSketchBorder
                      (click)="useSuggestion(suggestion)"
                    >
                      {{ suggestion }}
                    </button>
                  }
                </div>
              </div>
            }

            @for (item of renderedMessages(); track item.message.id) {
              @if (item.message.role === 'user') {
                <div class="flex justify-end">
                  <div
                    class="max-w-[85%] whitespace-pre-wrap rounded-3xl border border-secondary-foreground/30 bg-secondary px-4 py-2.5 text-[0.95rem] leading-relaxed text-secondary-foreground"
                    appSketchBorder="rect"
                  >
                    {{ item.message.content }}
                  </div>
                </div>
              } @else {
                <div class="flex gap-3">
                  <div
                    class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-marker-blue/60 text-primary"
                  >
                    <lucide-icon [img]="Sparkles" class="h-4 w-4" />
                  </div>
                  <div class="min-w-0 flex-1">
                    @if (item.thinking; as thinking) {
                      <!-- reasoning models inline their chain-of-thought in content (no API
                           field for it) — keep it visually separate from the answer -->
                      <details class="group/think mb-2 overflow-hidden rounded-lg border border-secondary-foreground/25 bg-secondary/30">
                        <summary
                          class="flex cursor-pointer list-none select-none items-center gap-1.5 px-3 py-2 text-xs font-medium text-secondary-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden"
                        >
                          <lucide-icon [img]="Brain" class="h-3.5 w-3.5" />
                          Thought process
                          <lucide-icon
                            [img]="ChevronRight"
                            class="ml-auto h-3.5 w-3.5 transition-transform group-open/think:rotate-90"
                          />
                        </summary>
                        <div class="border-t border-secondary-foreground/20 bg-card/60 px-3 py-2">
                          <p class="whitespace-pre-wrap text-[0.8rem] italic leading-relaxed text-muted-foreground">
                            {{ thinking }}
                          </p>
                        </div>
                      </details>
                    }
                    @if (item.html) {
                      <!-- innerHTML is sanitized by Angular; [S1] markers were turned into
                           #source-N anchors by linkSourceMarkers() -->
                      <div
                        class="chat-markdown"
                        [class.text-warning]="item.unavailable"
                        [innerHTML]="item.html"
                        (click)="onMarkdownClick($event, item.message)"
                      ></div>
                    }
                    @if (item.message.sources?.length) {
                      <div class="mt-2 flex flex-wrap gap-1">
                        @for (source of item.message.sources; track source.chunkId) {
                          <button
                            type="button"
                            class="chat-source-chip"
                            [title]="sourceTooltip(source)"
                            (click)="openSource(source)"
                          >
                            <span class="font-semibold">[{{ source.label }}]</span>
                            <span class="max-w-48 truncate">{{ source.title ?? sourceTypeLabel(source.sourceType) }}</span>
                          </button>
                        }
                      </div>
                    } @else if (item.message.retrievedChunkIds.length > 0) {
                      <div
                        class="mt-2 inline-flex items-center gap-1 rounded-full border border-secondary-foreground/25 bg-marker-mint/50 px-2 py-0.5 text-[0.72rem] text-secondary-foreground"
                        appSketchBorder="circle"
                      >
                        <lucide-icon [img]="FileText" class="h-3 w-3" />
                        {{ item.message.retrievedChunkIds.length }} source(s) used
                      </div>
                    }
                    <div class="mt-1.5 flex items-center gap-2">
                      <button
                        hlmBtn
                        variant="ghost"
                        size="icon-xs"
                        type="button"
                        class="text-muted-foreground"
                        (click)="copyMessage(item.message)"
                        title="Copy response"
                        aria-label="Copy response"
                      >
                        <lucide-icon [img]="Copy" class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              }
            }

            @if (store.sending()) {
              <div class="flex gap-3">
                <div
                  class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-marker-blue/60 text-primary"
                >
                  <lucide-icon [img]="Sparkles" class="h-4 w-4 animate-pulse" />
                </div>
                <div class="flex items-center gap-1 pt-2" aria-label="Assistant is thinking">
                  <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]"></span>
                  <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]"></span>
                  <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground"></span>
                </div>
              </div>
            }
          </div>
        </div>

        @if (!atBottom() && !store.loadingHistory()) {
          <button
            type="button"
            class="absolute bottom-3 left-1/2 z-10 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-primary/30 bg-accent text-accent-foreground transition-colors hover:bg-accent/70"
            appSketchBorder="circle"
            (click)="scrollToBottom()"
            aria-label="Scroll to latest"
          >
            <lucide-icon [img]="ArrowDown" class="h-4 w-4" />
          </button>
        }
      </div>

      <!-- composer -->
      <div class="border-t border-border bg-background/80 px-4 pb-3 pt-3 backdrop-blur-sm">
        <div class="mx-auto w-full max-w-3xl">
          @if (scopeEmpty()) {
            <div
              class="mb-2 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-surface px-3 py-2 text-xs text-warning"
            >
              <lucide-icon [img]="TriangleAlert" class="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span class="min-w-0 flex-1">
                There's nothing to read here yet. Add a note or document, give it a moment to be indexed, then check again.
              </span>
              <button type="button" class="shrink-0 underline underline-offset-2" (click)="recheckScope()">
                Check again
              </button>
            </div>
          }
          @if (store.error(); as error) {
            <div
              class="mb-2 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <span class="min-w-0 flex-1">{{ error }}</span>
              <button
                type="button"
                class="shrink-0 text-destructive/80 hover:text-destructive"
                (click)="store.clearError()"
                aria-label="Dismiss error"
              >
                <lucide-icon [img]="X" class="h-3.5 w-3.5" />
              </button>
            </div>
          }
          <form (submit)="onSubmit($event)">
            <div
              class="flex items-end gap-1.5 rounded-2xl border border-input bg-card p-1.5 transition-colors focus-within:border-primary/60"
              appSketchBorder
            >
              <textarea
                #composerInput
                rows="1"
                [value]="draft()"
                (input)="onInput($event)"
                (keydown)="onKeydown($event)"
                placeholder="Ask about your material…"
                aria-label="Message"
                title="Enter to send, Shift+Enter for a new line"
                [disabled]="store.sending() || store.loadingHistory() || !store.session()"
                class="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
              ></textarea>
              <button
                hlmBtn
                type="submit"
                size="icon"
                class="shrink-0 rounded-full"
                [disabled]="!canSend()"
                aria-label="Send message"
              >
                <lucide-icon [img]="ArrowUp" class="h-4 w-4" />
              </button>
            </div>
          </form>
          <p class="mt-2 text-center text-xs text-muted-foreground">
            The assistant can make mistakes — double-check important information.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class ChatPanelComponent {
  protected readonly store = inject(ChatStore);
  private readonly activeScope = inject(ActiveScopeStore);
  private readonly documents = inject(DocumentService);

  protected readonly draft = signal('');
  protected readonly historyOpen = signal(false);
  /** Whether the transcript is scrolled to the latest message — drives auto-scrolling. */
  protected readonly atBottom = signal(true);

  protected readonly ArrowUp = ArrowUp;
  protected readonly ArrowDown = ArrowDown;
  protected readonly Brain = Brain;
  protected readonly ChevronRight = ChevronRight;
  protected readonly Copy = Copy;
  protected readonly FileText = FileText;
  protected readonly History = History;
  protected readonly MessageSquare = MessageSquare;
  protected readonly Sparkles = Sparkles;
  protected readonly SquarePen = SquarePen;
  protected readonly TriangleAlert = TriangleAlert;
  protected readonly X = X;

  protected readonly suggestions = [
    'Summarize the notes in this workspace',
    'Quiz me on my study material',
    'Explain a concept I should review',
  ];

  private readonly scrollArea = viewChild<ElementRef<HTMLDivElement>>('scrollArea');
  private readonly composerInput = viewChild<ElementRef<HTMLTextAreaElement>>('composerInput');
  private lastSessionId: string | null = null;

  protected readonly canSend = computed(
    () =>
      this.draft().trim().length > 0 &&
      !this.store.sending() &&
      !this.store.loadingHistory() &&
      !!this.store.session() &&
      !this.scopeEmpty(),
  );

  /** A chat whose targets resolve to 0 chunks would 409 on send — block it up front. */
  protected readonly scopeEmpty = computed(() => {
    const summary = this.store.scopeSummary();
    return summary !== null && summary.resolvedChunks === 0;
  });

  /** Title bar text: derived from the first user message, like Gemini/Claude auto-naming. */
  protected readonly activeTitle = computed(() => {
    const firstUser = this.store.messages().find(message => message.role === 'user');
    if (firstUser) {
      const text = firstUser.content.replace(/\s+/g, ' ').trim();
      return text.length > 64 ? `${text.slice(0, 64)}…` : text;
    }
    const session = this.store.session();
    return session ? this.sessionLabel(session) : 'New chat';
  });

  /** Messages prepared once per change: thinking split out, markdown rendered. */
  protected readonly renderedMessages = computed<RenderedMessage[]>(() =>
    this.store.messages().map(message => {
      if (message.role === 'user') {
        return { message, thinking: null, html: null, unavailable: false };
      }
      const parts = splitAssistantContent(message.content);
      return {
        message,
        thinking: parts.thinking,
        html: parts.answer
          ? linkSourceMarkers(renderAssistantMarkdown(parts.answer))
          : null,
        unavailable: this.isUnavailable(message),
      };
    }),
  );

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      if (!scope) return;
      // The store lives at root scope — when the panel is re-created (tab switch) for the
      // same scope, keep the in-memory conversation instead of snapping back to the newest.
      const current = this.store.session();
      const sameScope = current?.scopeId === scope.scopeId && current?.scopeType === scope.scopeType;
      if (!sameScope) this.store.resumeOrStart(scope);
    });

    afterRenderEffect(() => {
      const messages = this.store.messages();
      const sending = this.store.sending();
      const sessionId = this.store.session()?.id ?? null;
      const el = this.scrollArea()?.nativeElement;
      if (!el) return;
      // A new conversation always starts at the latest message; otherwise only auto-scroll
      // when the user is already near the bottom, so reading history isn't interrupted.
      const sessionChanged = sessionId !== this.lastSessionId;
      this.lastSessionId = sessionId;
      if (sessionChanged || this.atBottom()) {
        el.scrollTop = el.scrollHeight;
      }
      void messages;
      void sending;
    });
  }

  protected startNew() {
    this.historyOpen.set(false);
    const scope = this.activeScope.scope();
    if (scope) this.store.startNewSession(scope);
  }

  /** Continue the conversation picked from the history popover. */
  protected chooseSession(session: ChatSession) {
    this.historyOpen.set(false);
    if (session.id !== this.store.session()?.id) this.store.selectSession(session);
  }

  /** Session titles are server-side "Chat — <locale date>" — show just the date part. */
  protected sessionLabel(session: ChatSession): string {
    const title = session.title?.trim() ?? '';
    const cleaned = title.startsWith('Chat — ') ? title.slice('Chat — '.length) : title;
    return cleaned || 'Untitled chat';
  }

  protected useSuggestion(text: string) {
    this.draft.set(text);
    this.composerInput()?.nativeElement.focus();
  }

  protected onInput(event: Event) {
    const el = event.target as HTMLTextAreaElement;
    this.draft.set(el.value);
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  /** Enter sends, Shift+Enter adds a line — the convention in Gemini/Claude composers. */
  protected onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.submit();
    }
  }

  protected onSubmit(event: Event) {
    event.preventDefault();
    this.submit();
  }

  protected onScroll(event: Event) {
    const el = event.target as HTMLElement;
    this.atBottom.set(el.scrollHeight - el.scrollTop - el.clientHeight < 64);
  }

  protected scrollToBottom() {
    const el = this.scrollArea()?.nativeElement;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    this.atBottom.set(true);
  }

  protected async copyMessage(message: ChatMessage) {
    try {
      await navigator.clipboard.writeText(message.content);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Could not copy the response');
    }
  }

  /**
   * The backend returns "(Assistant unavailable: …)" as a normal 200 assistant
   * message when the LLM cannot be reached — flag it visually instead of treating
   * it as a transport error.
   */
  protected isUnavailable(message: ChatMessage): boolean {
    return message.role === 'assistant' && message.content.startsWith('(Assistant unavailable');
  }

  /** Delegate clicks on inline `[S1]` chips to the message's persisted sources. */
  protected onMarkdownClick(event: MouseEvent, message: ChatMessage) {
    const target = event.target as Element | null;
    const anchor = target?.closest('a[href^="#source-"]');
    if (!anchor) return;
    event.preventDefault();
    const index = Number(anchor.getAttribute('href')?.replace('#source-', '') ?? 0);
    const source = message.sources?.[index - 1];
    if (source) this.openSource(source);
  }

  /**
   * Documents have no in-app route — the content endpoint serves the raw file.
   * Notes and scribbles open from their own tabs, so point the user there.
   */
  protected openSource(source: RetrievedSource) {
    if (source.sourceType === 'document') {
      this.openDocument(source);
      return;
    }
    toast.info(source.title ?? this.sourceTypeLabel(source.sourceType), {
      description: [source.locator, source.headingPath, `Open it from the ${this.sourceTypePlural(source.sourceType)} tab.`]
        .filter(Boolean)
        .join(' · '),
    });
  }

  /** The file needs the bearer token, so fetch it and show the blob instead of opening its URL. */
  private openDocument(source: RetrievedSource) {
    // opened synchronously: browsers block pop-ups that are not a direct result of the click
    const tab = window.open('', '_blank');
    this.documents.getContent(source.sourceId).subscribe({
      next: (blob) => {
        const viewable = blob.type === 'application/pdf' || blob.type === 'text/plain' || /^image\/(png|jpeg)$/.test(blob.type);
        const url = URL.createObjectURL(blob);
        if (viewable && tab) {
          tab.location.href = url;
        } else {
          tab?.close();
          const link = document.createElement('a');
          link.href = url;
          link.download = source.title ?? 'document';
          link.click();
        }
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => {
        tab?.close();
        toast.error("Couldn't open the document", { description: 'It may have been deleted.' });
      },
    });
  }

  protected sourceTooltip(source: RetrievedSource): string {
    return [source.sourceType, source.title, source.locator, source.headingPath]
      .filter(Boolean)
      .join(' · ');
  }

  protected sourceTypeLabel(type: RetrievedSource['sourceType']): string {
    return type.charAt(0).toUpperCase() + type.slice(1);
  }

  private sourceTypePlural(type: RetrievedSource['sourceType']): string {
    return type === 'scribble' ? 'Scribbles' : `${this.sourceTypeLabel(type)}s`;
  }

  protected recheckScope() {
    const session = this.store.session();
    if (session) this.store.refreshScopeSummary(session.id);
  }

  private submit() {
    const content = this.draft().trim();
    if (!content || !this.canSend()) return;
    this.store.sendMessage(content);
    this.draft.set('');
    const el = this.composerInput()?.nativeElement;
    if (el) {
      el.style.height = 'auto';
      el.focus();
    }
  }
}
