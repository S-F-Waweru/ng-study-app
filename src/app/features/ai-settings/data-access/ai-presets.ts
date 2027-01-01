import { AiProviderType } from './ai-settings.model';

/** Where a chat model can run. Everything except Ollama speaks the OpenAI API. */
export interface AiPreset {
  id: string;
  label: string;
  provider: AiProviderType;
  baseUrl: string;
  /** Page where the user creates an API key; null when none is needed. */
  keyUrl: string | null;
  /** Model filled in when the preset is chosen. */
  model?: string;
}

export const AI_PRESETS: readonly AiPreset[] = [
  { id: 'ollama', label: 'Ollama (this computer)', provider: 'Ollama', baseUrl: 'http://localhost:11434', keyUrl: null },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    provider: 'OpenAiCompatible',
    baseUrl: 'https://api.deepseek.com',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    model: 'deepseek-flash',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    provider: 'OpenAiCompatible',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    id: 'groq',
    label: 'Groq',
    provider: 'OpenAiCompatible',
    baseUrl: 'https://api.groq.com/openai',
    keyUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    provider: 'OpenAiCompatible',
    baseUrl: 'https://openrouter.ai/api',
    keyUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    provider: 'OpenAiCompatible',
    baseUrl: 'https://api.openai.com',
    keyUrl: 'https://platform.openai.com/api-keys',
  },
];

export const CUSTOM_PRESET = 'custom';

export function hostOf(url: string): string | null {
  try {
    return new URL(url.trim()).host;
  } catch {
    return null;
  }
}

/** The preset a saved provider + URL belongs to. Any Ollama address counts as Ollama. */
export function presetFor(provider: AiProviderType, baseUrl: string): string {
  if (provider === 'Ollama') return 'ollama';
  const host = hostOf(baseUrl);
  return AI_PRESETS.find((p) => p.provider === provider && hostOf(p.baseUrl) === host)?.id ?? CUSTOM_PRESET;
}
