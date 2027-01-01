/**
 * Types mirroring the backend `/api/ai/*` contracts (backend spec §3.1 / §4 / §7.2).
 */

export type AiProviderType = 'Ollama' | 'OpenAiCompatible';

export const AI_PROVIDERS: readonly AiProviderType[] = ['Ollama', 'OpenAiCompatible'];

/** `GET /api/ai/settings` — API keys are never returned raw, only masked previews. */
export interface AiSettingsDto {
  chatProvider: AiProviderType;
  chatBaseUrl: string;
  chatModel: string;
  chatApiKeySet: boolean;
  chatApiKeyPreview: string | null;
  /** Fully resolved: falls back to the built-in default when unset server-side. */
  guardrails: string;
  systemPromptTemplate: string;
  embeddingProvider: AiProviderType;
  embeddingBaseUrl: string;
  embeddingModel: string;
  embeddingApiKeySet: boolean;
  embeddingApiKeyPreview: string | null;
  /** Must be 768 (vector(768) column) — fixed by the backend schema. */
  embeddingDimensions: number;
  updatedAt: string;
  /** Online reader for badly scanned pages; `visionModel` is null while it is off. */
  visionProvider: AiProviderType | null;
  visionBaseUrl: string | null;
  visionModel: string | null;
  visionApiKeySet: boolean;
  visionApiKeyPreview: string | null;
}

/**
 * `PUT /api/ai/settings` body.
 *
 * Merge semantics for the optional fields (backend §4.4):
 * - `null` = keep the stored value
 * - `""`   = clear the stored key / reset guardrails & template to built-in defaults
 * - value  = replace (keys are trimmed)
 *
 * `chatProvider`, `chatBaseUrl`, `chatModel`, `embeddingProvider`, `embeddingBaseUrl`
 * and `embeddingModel` must be sent on every save.
 */
export interface UpdateAiSettingsRequest {
  chatProvider: AiProviderType;
  chatBaseUrl: string;
  chatModel: string;
  chatApiKey: string | null;
  embeddingProvider: AiProviderType;
  embeddingBaseUrl: string;
  embeddingModel: string;
  embeddingApiKey: string | null;
  embeddingDimensions?: number | null;
  guardrails?: string | null;
  systemPromptTemplate?: string | null;
  visionProvider?: AiProviderType | null;
  visionBaseUrl?: string | null;
  visionApiKey?: string | null;
  /** `null` keeps the page reader as it is, `""` switches it off. */
  visionModel?: string | null;
}

/**
 * `POST /api/ai/test` body — every field is optional.
 * `{}` (or `null` fields) tests the saved settings; supplied fields are merged
 * in field-by-field so unsaved form values can be tested before saving.
 */
export interface TestAiRequest {
  chatProvider?: AiProviderType | null;
  chatBaseUrl?: string | null;
  chatApiKey?: string | null;
  chatModel?: string | null;
  embeddingProvider?: AiProviderType | null;
  embeddingBaseUrl?: string | null;
  embeddingApiKey?: string | null;
  embeddingModel?: string | null;
  visionProvider?: AiProviderType | null;
  visionBaseUrl?: string | null;
  visionApiKey?: string | null;
  visionModel?: string | null;
}

export interface ChatConnectionResult {
  success: boolean;
  message: string;
  models: string[];
  modelAvailable: boolean;
}

export interface EmbeddingConnectionResult {
  success: boolean;
  dimensions: number | null;
  dimensionsMatchSchema: boolean;
  message: string;
}

/** `POST /api/ai/test` response — failures are reported in the 200 body, never as HTTP errors. */
export interface AiTestReport {
  chat: ChatConnectionResult;
  embeddings: EmbeddingConnectionResult;
  /** Null while the page reader is off. */
  vision: { success: boolean; message: string } | null;
}
