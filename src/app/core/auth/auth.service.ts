import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiError, ApiService } from '../services/api.service';
import { AuthMessage, AuthTokens, AuthUser, RegistrationMode } from './auth.model';

export const REFRESH_TOKEN_KEY = 'studyapp.refreshToken';
const REFRESH_LOCK = 'studyapp.refresh';
/** A token this close to its deadline is treated as expired, so requests don't race it. */
const EXPIRY_MARGIN_MS = 10_000;
const REFRESH_TIMEOUT_MS = 15_000;

/** The server no longer accepts this session: the user has to sign in again. */
export class SessionExpiredError extends ApiError {
  constructor() {
    super(401, 'Your session has ended. Sign in again.');
    this.name = 'SessionExpiredError';
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly window = inject(DOCUMENT).defaultView;

  private accessToken: string | null = null; // memory only
  private expiresAt = 0;
  private refreshInFlight: Promise<string> | null = null;

  private readonly userState = signal<AuthUser | null>(null);
  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.roles.includes('Admin') ?? false);
  readonly displayName = computed(() => this.user()?.displayName || this.user()?.email || '');

  constructor() {
    // signing out in one tab signs out the others
    this.window?.addEventListener('storage', (event) => {
      if (event.key === REFRESH_TOKEN_KEY && event.newValue === null && this.user()) {
        this.clear();
        this.redirectToLogin();
      }
    });
  }

  /** The current access token, or null when it is missing or about to expire. */
  token(): string | null {
    return this.accessToken && Date.now() < this.expiresAt - EXPIRY_MARGIN_MS
      ? this.accessToken
      : null;
  }

  async login(email: string, password: string): Promise<void> {
    this.store(await firstValueFrom(this.api.post<AuthTokens>('/auth/login', { email, password })));
  }

  async registrationMode(): Promise<RegistrationMode> {
    return (await firstValueFrom(this.api.get<{ mode: RegistrationMode }>('/auth/registration'))).mode;
  }

  /** Resolves to 'confirm-email' when the server wants the address confirmed before sign-in. */
  async register(
    email: string,
    password: string,
    displayName: string | null,
    inviteToken: string | null = null,
  ): Promise<'signed-in' | 'confirm-email'> {
    const result = await firstValueFrom(
      this.api.post<AuthTokens | AuthMessage>('/auth/register', {
        email,
        password,
        displayName,
        inviteToken,
      }),
    );
    if (!('accessToken' in result)) return 'confirm-email';
    this.store(result);
    return 'signed-in';
  }

  forgotPassword(email: string): Promise<AuthMessage> {
    return firstValueFrom(this.api.post<AuthMessage>('/auth/forgot-password', { email }));
  }

  resetPassword(email: string, token: string, newPassword: string): Promise<void> {
    return firstValueFrom(
      this.api.post<void>('/auth/reset-password', { email, token, newPassword }),
    );
  }

  confirmEmail(userId: string, token: string): Promise<void> {
    return firstValueFrom(this.api.post<void>('/auth/confirm-email', { userId, token }));
  }

  resendConfirmation(email: string): Promise<AuthMessage> {
    return firstValueFrom(this.api.post<AuthMessage>('/auth/resend-confirmation', { email }));
  }

  /** The server revokes every session on success, so a fresh sign-in follows immediately. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const email = this.user()?.email;
    await firstValueFrom(
      this.api.post<void>('/auth/change-password', { currentPassword, newPassword }),
    );
    if (email) await this.login(email, newPassword);
  }

  /**
   * Single-flight: refresh tokens rotate and the server treats a second use as theft,
   * revoking the whole session. Callers in this tab share one request; other tabs are
   * kept out by a Web Lock and re-read the token the winner stored.
   */
  refresh(): Promise<string> {
    this.refreshInFlight ??= this.withLock(() => this.rotate()).finally(
      () => (this.refreshInFlight = null),
    );
    return this.refreshInFlight;
  }

  /** Called once at startup. Never rejects: without a session the guards show the sign-in page. */
  async restore(): Promise<void> {
    if (!this.storedToken()) return;
    try {
      await this.refresh();
    } catch {
      // Expired sessions are already cleared. If the server was unreachable the token is
      // kept, so reloading the page later still restores the session.
    }
  }

  async logout(): Promise<void> {
    const refreshToken = this.storedToken();
    this.clear();
    if (refreshToken) {
      await firstValueFrom(
        this.api.post<void>('/auth/logout', { refreshToken }, { timeoutMs: 5_000 }),
      ).catch(() => undefined);
    }
    this.redirectToLogin();
  }

  async logoutEverywhere(): Promise<void> {
    await firstValueFrom(this.api.post<void>('/auth/logout-all', {}));
    this.clear();
    this.redirectToLogin();
  }

  /** The session died while the app was in use: go back to sign-in, then return here. */
  expireSession(): void {
    if (!this.user()) return;
    this.clear();
    const location = this.window?.location;
    this.redirectToLogin(location ? location.pathname + location.search : undefined);
  }

  private async rotate(): Promise<string> {
    const refreshToken = this.storedToken();
    if (!refreshToken) throw new SessionExpiredError();
    try {
      const tokens = await firstValueFrom(
        this.api.post<AuthTokens>(
          '/auth/refresh',
          { refreshToken },
          { timeoutMs: REFRESH_TIMEOUT_MS },
        ),
      );
      const previous = this.user();
      this.store(tokens);
      // another tab signed in as someone else: drop everything loaded for the old account
      if (previous && previous.id !== tokens.user.id) this.window?.location.reload();
      return tokens.accessToken;
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 401) {
        this.removeStoredToken();
        throw new SessionExpiredError();
      }
      throw error; // offline or server error: the session itself may still be fine
    }
  }

  private withLock<T>(work: () => Promise<T>): Promise<T> {
    const locks = this.window?.navigator?.locks; // absent on plain http (except localhost)
    return locks ? (locks.request(REFRESH_LOCK, work) as Promise<T>) : work();
  }

  private store(tokens: AuthTokens): void {
    this.accessToken = tokens.accessToken;
    this.expiresAt = Date.parse(tokens.expiresAtUtc);
    this.window?.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    this.userState.set(tokens.user);
  }

  private clear(): void {
    this.accessToken = null;
    this.expiresAt = 0;
    this.removeStoredToken();
    this.userState.set(null);
  }

  private storedToken(): string | null {
    return this.window?.localStorage.getItem(REFRESH_TOKEN_KEY) ?? null;
  }

  private removeStoredToken(): void {
    this.window?.localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  /** A full page load on purpose: the root-level stores still hold the old account's data. */
  private redirectToLogin(returnUrl?: string): void {
    const query =
      returnUrl && returnUrl !== '/' ? `?returnUrl=${encodeURIComponent(returnUrl)}` : '';
    this.window?.location.assign(`/login${query}`);
  }
}
