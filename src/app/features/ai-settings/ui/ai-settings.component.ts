import { Component, computed, effect, inject, signal, OnInit } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { SettingsPageComponent } from '../../../shared/ui/settings-page.component';
import { AI_PRESETS, hostOf, presetFor } from '../data-access/ai-presets';
import {
  LucideAngularModule,
  ChevronRight,
  CircleCheck,
  CircleX,
} from 'lucide-angular';
import { AiSettingsStore } from '../data-access/ai-settings.store';
import {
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
  imports: [SettingsPageComponent, HlmButtonImports, HlmInputImports, HlmLabelImports, LucideAngularModule],
  templateUrl: './ai-settings.component.html',
})
export class AiSettingsComponent implements OnInit {
  protected readonly store = inject(AiSettingsStore);

  protected readonly presets = AI_PRESETS;

  protected readonly ChevronRight = ChevronRight;
  protected readonly CircleCheck = CircleCheck;
  protected readonly CircleX = CircleX;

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

  // ---- page reader form state ----
  /** A preset id, 'custom', or 'off'. */
  protected readonly readerPreset = signal('off');
  protected readonly readerProvider = signal<AiProviderType>('OpenAiCompatible');
  protected readonly readerBaseUrl = signal('');
  protected readonly readerModel = signal('');
  protected readonly readerApiKeyInput = signal('');
  protected readonly readerKeyUrl = computed(() => AI_PRESETS.find((p) => p.id === this.readerPreset())?.keyUrl ?? null);
  protected readonly readerHasKey = computed(() => {
    const saved = this.store.settings();
    return !!saved?.visionApiKeySet && hostOf(saved.visionBaseUrl ?? '') === hostOf(this.readerBaseUrl());
  });
  /** The server uses the chat key when both run on the same service. */
  protected readonly readerSharesChatKey = computed(
    () =>
      hostOf(this.readerBaseUrl()) !== null &&
      hostOf(this.readerBaseUrl()) === hostOf(this.chatBaseUrl()) &&
      !this.chatApiKeyClear() &&
      (this.chatApiKeyInput().trim() !== '' || this.hasStoredKey()),
  );
  private readonly readerReady = computed(
    () =>
      this.readerPreset() === 'off' ||
      (this.readerModel().trim() !== '' &&
        this.readerBaseUrl().trim() !== '' &&
        (!this.readerKeyUrl() || this.readerApiKeyInput().trim() !== '' || this.readerHasKey() || this.readerSharesChatKey())),
  );

  // ---- prompt form state ----
  protected readonly guardrails = signal('');
  protected readonly guardrailsTouched = signal(false);
  protected readonly promptTemplate = signal('');
  protected readonly promptTemplateTouched = signal(false);

  protected readonly preset = signal('ollama');
  protected readonly keyUrl = computed(() => AI_PRESETS.find((p) => p.id === this.preset())?.keyUrl ?? null);
  /** False for a model on this machine or network, so the privacy note only shows when it applies. */
  protected readonly online = computed(() => this.chatBaseUrl().trim().toLowerCase().startsWith('https://'));
  /** The server keeps a key only for the host it was entered for. */
  protected readonly hasStoredKey = computed(() => {
    const saved = this.store.settings();
    return !!saved?.chatApiKeySet && hostOf(saved.chatBaseUrl) === hostOf(this.chatBaseUrl());
  });

  /** Required endpoints must be filled before a save can be attempted (§4.4 validation rules). */
  protected readonly canSave = computed(
    () =>
      this.chatBaseUrl().trim() !== '' &&
      this.chatModel().trim() !== '' &&
      (!this.keyUrl() || this.chatApiKeyInput().trim() !== '' || (this.hasStoredKey() && !this.chatApiKeyClear())) &&
      this.embeddingBaseUrl().trim() !== '' &&
      this.embeddingModel().trim() !== '' &&
      this.readerReady(),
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

  protected choosePreset(id: string) {
    const saved = this.store.settings();
    const savedPreset = saved ? presetFor(saved.chatProvider, saved.chatBaseUrl) : null;
    const preset = AI_PRESETS.find((p) => p.id === id);

    this.store.clearReport();
    this.preset.set(id);
    this.chatApiKeyInput.set('');
    this.chatApiKeyClear.set(false);
    this.chatProvider.set(preset?.provider ?? 'OpenAiCompatible');

    if (saved && savedPreset === id) {
      this.chatBaseUrl.set(saved.chatBaseUrl);
      this.chatModel.set(saved.chatModel);
      return;
    }
    // the search model usually runs on the same Ollama, at an address already known to work
    const ollama = id === 'ollama' && saved?.embeddingProvider === 'Ollama' ? saved.embeddingBaseUrl : null;
    this.chatBaseUrl.set(ollama ?? preset?.baseUrl ?? '');
    this.chatModel.set(preset?.model ?? '');
  }

  protected chooseReader(id: string) {
    const saved = this.store.settings();
    const preset = AI_PRESETS.find((p) => p.id === id);
    const unchanged = !!saved?.visionModel && this.savedReader(saved) === id;

    this.store.clearReport();
    this.readerPreset.set(id);
    this.readerApiKeyInput.set('');
    this.readerProvider.set(preset?.provider ?? 'OpenAiCompatible');
    this.readerBaseUrl.set(unchanged ? (saved.visionBaseUrl ?? '') : (preset?.baseUrl ?? ''));
    this.readerModel.set(unchanged ? (saved.visionModel ?? '') : (preset?.model ?? ''));
  }

  private savedReader(settings: AiSettingsDto): string {
    return settings.visionModel && settings.visionBaseUrl
      ? presetFor(settings.visionProvider ?? 'OpenAiCompatible', settings.visionBaseUrl)
      : 'off';
  }

  /** `visionModel: ''` is how the API is told that the reader is off. */
  private readerFields() {
    if (this.readerPreset() === 'off') return { visionModel: '' };
    return {
      visionProvider: this.readerProvider(),
      visionBaseUrl: this.readerBaseUrl().trim(),
      visionModel: this.readerModel().trim(),
      visionApiKey: this.effectiveKey(this.readerApiKeyInput(), false),
    };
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
      ...this.readerFields(),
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
      ...this.readerFields(),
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
    this.preset.set(presetFor(settings.chatProvider, settings.chatBaseUrl));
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

    const reader = this.savedReader(settings);
    this.readerPreset.set(reader);
    this.readerProvider.set(settings.visionProvider ?? 'OpenAiCompatible');
    this.readerBaseUrl.set(settings.visionBaseUrl ?? '');
    this.readerModel.set(settings.visionModel ?? '');
    this.readerApiKeyInput.set('');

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
