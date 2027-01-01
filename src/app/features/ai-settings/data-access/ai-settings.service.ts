import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { AiSettingsDto, AiTestReport, TestAiRequest, UpdateAiSettingsRequest } from './ai-settings.model';

@Injectable({ providedIn: 'root' })
export class AiSettingsService {
  private readonly api = inject(ApiService);
  private readonly base = '/ai';

  /** GET /api/ai/settings — current settings (API keys come back masked). */
  getSettings() {
    return this.api.get<AiSettingsDto>(`${this.base}/settings`);
  }

  /** PUT /api/ai/settings — merge semantics apply to keys/guardrails/template (see model docs). */
  updateSettings(request: UpdateAiSettingsRequest) {
    return this.api.put<AiSettingsDto>(`${this.base}/settings`, request);
  }

  /** POST /api/ai/test — connection failures are reported inside the 200 report body. */
  testConnection(request: TestAiRequest) {
    return this.api.post<AiTestReport>(`${this.base}/test`, request, {
      // probing a provider can be slow when it has to load a model — don't cut it short
      timeoutMs: 120_000,
    });
  }
}
