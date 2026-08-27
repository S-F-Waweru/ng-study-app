import { Component, effect, inject, signal, ElementRef, viewChild, afterRenderEffect } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble'; // Adjust path if copied to a local shared UI directory
import { LucideAngularModule, Send, FileText } from 'lucide-angular';
import { ChatStore } from '../data-access/chat.store';
import { ActiveScopeStore } from '../../../core/store/active-scope.store';

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [HlmButtonImports, HlmBubbleImports, LucideAngularModule],
  template: `
    <div class="flex flex-col h-full">
      <div class="flex items-center justify-between border-b border-border px-3 py-2">
        <span class="text-xs font-medium text-muted-foreground uppercase">{{ store.session()?.title }}</span>
        <button hlmBtn variant="ghost" size="sm" (click)="startNew()">New Chat</button>
      </div>

      <div #scrollArea class="flex-1 overflow-y-auto p-4 space-y-4">
        @if (!store.session()) {
          <p class="text-muted-foreground text-sm">Starting chat…</p>
        }

        @for (message of store.messages(); track message.id) {
          <div class="flex w-full" [class.justify-end]="message.role === 'user'">
            <div
              hlmBubble
              [variant]="message.role === 'user' ? 'default' : 'muted'"
              class="max-w-[75%]"
            >
              <p class="whitespace-pre-wrap text-sm">{{ message.content }}</p>
              @if (message.retrievedChunkIds.length > 0) {
                <div class="flex items-center gap-1 mt-1 text-xs opacity-70">
                  <lucide-icon [img]="FileText" class="w-3 h-3" />
                  {{ message.retrievedChunkIds.length }} source(s) used
                </div>
              }
            </div>
          </div>
        }

        @if (store.sending()) {
          <div class="flex w-full">
            <div hlmBubble variant="muted" class="text-muted-foreground text-sm">Thinking…</div>
          </div>
        }
      </div>

      <form (submit)="onSubmit($event)" class="flex gap-2 border-t border-border p-3">
        <input
          [value]="draft()"
          (input)="draft.set($any($event.target).value)"
          placeholder="Ask something about this scope…"
          class="flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground"
          [disabled]="store.sending() || !store.session()"
        />
        <button
          hlmBtn
          type="submit"
          [disabled]="store.sending() || !draft().trim() || !store.session()"
        >
          <lucide-icon [img]="Send" class="w-4 h-4" />
        </button>
      </form>
    </div>
  `,
})
export class ChatPanelComponent {
  protected readonly store = inject(ChatStore);
  private readonly activeScope = inject(ActiveScopeStore);

  protected readonly draft = signal('');
  protected readonly Send = Send;
  protected readonly FileText = FileText;

  private readonly scrollArea = viewChild<ElementRef<HTMLDivElement>>('scrollArea');

  constructor() {
    effect(() => {
      const scope = this.activeScope.scope();
      if (scope) this.store.resumeOrStart(scope);
    });

    afterRenderEffect(() => {
      const messages = this.store.messages();
      const el = this.scrollArea()?.nativeElement;
      if (el && messages.length > 0) el.scrollTop = el.scrollHeight;
    });
  }

  startNew() {
    const scope = this.activeScope.scope();
    if (scope) this.store.startNewSession(scope);
  }

  onSubmit(event: Event) {
    event.preventDefault();
    const content = this.draft().trim();
    if (!content) return;
    this.store.sendMessage(content);
    this.draft.set('');
  }
}
