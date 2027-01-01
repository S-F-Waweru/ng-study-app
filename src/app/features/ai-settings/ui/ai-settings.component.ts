import { Component, computed, effect, inject, signal, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import {
  LucideAngularModule,
  ArrowLeft,
  CircleCheck,
  CircleX,
  Wrench,
} from 'lucide-angular';
import { AiSettingsStore } from '../data-access/ai-settings.store';
import {
  AI_PROVIDERS,
  AiProviderType,
  AiSettingsDto,
  UpdateAiSettingsRequest,
} from '../data-access/ai-settings.model';

const TEMPLATE_PLACEHOLDERS = ['{guardrails}', '{workspace_context}', '{retrieved_context}'] as const;

/**
 * AI settings page (backend spec §4): provider/base-url/model/API-key for chat
 * and embeddings, global guardrails and the system prompt template.
 *
 * Merge semantics on save (§4.4): blank key inputs keep the stored key, the
 * explicit "clear" checkboxes send "" to remove a stored key, and the
 * "reset to default" buttons send "" to fall back to the built-in guardrails/template.
 */
@Component({
  selector: 'app-ai-settings',
  standalone: true,
  imports: [RouterLink, HlmButtonImports, HlmInputImports, HlmLabelImports, LucideAngularModule],
  templateUrl: './ai-settings.component.html',
})
export class AiSettingsComponent implements OnInit {
  protected readonly store = inject(AiSettingsStore);

  protected readonly providers = AI_PROVIDERS;
  protected readonly placeholders = TEMPLATE_PLACEHOLDERS;

  protected readonly ArrowLeft = ArrowLeft;
  protected readonly CircleCheck = CircleCheck;
  protected readonly CircleX = CircleX;
  protected readonly Wrench = Wrench;

  // ---- chat form state ----
  protected readonly chatProvider = signal<AiProviderType>('Ollama');
  protected readonly chatBaseUrl = signal('');
  protected readonly chatModel = signal('');
  protected readonly chatApiKeyInput = signal('');
  protected readonly chatApiKeyClear = signal(false);

  // ---- embedding form state ----
  protected readonly embeddingProvider = signal<AiProviderType>('Ollama');
  protected readonly embeddingBaseUrl = signal('');
  protected readonly embeddingModel = signal('');
  protected readonly embeddingApiKeyInput = signal('');
  protected readonly embeddingApiKeyClear = signal(false);

  // ---- prompt form state ----
  protected readonly guardrails = signal('');
  protected readonly guardrailsTouched = signal(false);
  protected readonly promptTemplate = signal('');
  protected readonly promptTemplateTouched = signal(false);

  /** Required endpoints must be filled before a save can be attempted (§4.4 validation rules). */
  protected readonly canSave = computed(
    () =>
      this.chatBaseUrl().trim() !== '' &&
      this.chatModel().trim() !== '' &&
      this.embeddingBaseUrl().trim() !== '' &&
      this.embeddingModel().trim() !== '',
  );

  /** Soft warning: a custom template should keep all three placeholders (§4.6). */
  protected readonly missingPlaceholders = computed(() => {
    const template = this.promptTemplate();
    if (this.promptTemplateTouched() && template.trim() === '') return [];
    return TEMPLATE_PLACEHOLDERS.filter(placeholder => !template.includes(placeholder));
  });

  constructor() {
    // re-seed the form whenever the server settings change (first load, after save)
    effect(() => {
      const settings = this.store.settings();
      if (settings) this.seedFrom(settings);
    });
  }

  ngOnInit() {
    this.store.load();
  }

  protected save() {
    if (!this.canSave()) return;
    this.store.save({
      chatProvider: this.chatProvider(),
      chatBaseUrl: this.chatBaseUrl().trim(),
      chatModel: this.chatModel().trim(),
      chatApiKey: this.effectiveKey(this.chatApiKeyInput(), this.chatApiKeyClear()),
      embeddingProvider: this.embeddingProvider(),
      embeddingBaseUrl: this.embeddingBaseUrl().trim(),
      embeddingModel: this.embeddingModel().trim(),
      embeddingApiKey: this.effectiveKey(this.embeddingApiKeyInput(), this.embeddingApiKeyClear()),
      embeddingDimensions: null, // always 768 — fixed by the vector(768) column
      guardrails: this.guardrailsTouched() ? this.guardrails() : null,
      systemPromptTemplate: this.promptTemplateTouched() ? this.promptTemplate() : null,
    } satisfies UpdateAiSettingsRequest);
  }

  /** Tests the *current form values* (unsaved edits included) via field-by-field merge (§4.8). */
  protected test() {
    this.store.test({
      chatProvider: this.chatProvider(),
      chatBaseUrl: this.chatBaseUrl().trim() || null,
      chatModel: this.chatModel().trim() || null,
      chatApiKey: this.effectiveKey(this.chatApiKeyInput(), this.chatApiKeyClear()),
      embeddingProvider: this.embeddingProvider(),
      embeddingBaseUrl: this.embeddingBaseUrl().trim() || null,
      embeddingModel: this.embeddingModel().trim() || null,
      embeddingApiKey: this.effectiveKey(this.embeddingApiKeyInput(), this.embeddingApiKeyClear()),
    });
  }

  protected onGuardrailsInput(event: Event) {
    this.guardrails.set((event.target as HTMLTextAreaElement).value);
    this.guardrailsTouched.set(true);
  }

  protected onTemplateInput(event: Event) {
    this.promptTemplate.set((event.target as HTMLTextAreaElement).value);
    this.promptTemplateTouched.set(true);
  }

  /** "" = reset to the built-in default on save (§4.4). */
  protected resetGuardrails() {
    this.guardrails.set('');
    this.guardrailsTouched.set(true);
  }

  protected resetTemplate() {
    this.promptTemplate.set('');
    this.promptTemplateTouched.set(true);
  }

  private seedFrom(settings: AiSettingsDto) {
    this.chatProvider.set(settings.chatProvider);
    this.chatBaseUrl.set(settings.chatBaseUrl);
    this.chatModel.set(settings.chatModel);
    this.chatApiKeyInput.set('');
    this.chatApiKeyClear.set(false);

    this.embeddingProvider.set(settings.embeddingProvider);
    this.embeddingBaseUrl.set(settings.embeddingBaseUrl);
    this.embeddingModel.set(settings.embeddingModel);
    this.embeddingApiKeyInput.set('');
    this.embeddingApiKeyClear.set(false);

    this.guardrails.set(settings.guardrails);
    this.guardrailsTouched.set(false);
    this.promptTemplate.set(settings.systemPromptTemplate);
    this.promptTemplateTouched.set(false);
  }

  /**
   * Blank input → null (keep stored key); explicit clear → "" (clear stored key);
   * otherwise the trimmed new key (§4.4).
   */
  private effectiveKey(input: string, clear: boolean): string | null {
    if (clear) return '';
    const trimmed = input.trim();
    return trimmed === '' ? null : trimmed;
  }
}
