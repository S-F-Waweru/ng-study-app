import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthTokens } from './auth.model';
import { AuthService, REFRESH_TOKEN_KEY } from './auth.service';

const api = environment.apiUrl;
const tick = () => new Promise((resolve) => setTimeout(resolve));
const ok = <T>(data: T) => ({
  isSuccess: true,
  statusCode: 200,
  data,
  message: null,
  errors: null,
});
const denied = { isSuccess: false, statusCode: 401, data: null, message: 'No', errors: null };

function tokens(n: number, lifetimeMs = 900_000): AuthTokens {
  return {
    accessToken: `access-${n}`,
    expiresAtUtc: new Date(Date.now() + lifetimeMs).toISOString(),
    refreshToken: `refresh-${n}`,
    refreshTokenExpiresAtUtc: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    user: { id: 'u1', email: 'a@example.com', displayName: 'A', emailConfirmed: true, roles: [] },
  };
}

describe('authentication', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => backend.verify());

  async function signIn(lifetimeMs?: number) {
    const done = auth.login('a@example.com', 'pw');
    backend.expectOne(`${api}/auth/login`).flush(ok(tokens(1, lifetimeMs)));
    await done;
  }

  it('sends the access token to the API and nowhere else', async () => {
    await signIn();
    http.get(`${api}/notes`).subscribe();
    http.get('https://elsewhere.example/file').subscribe();

    const own = backend.expectOne(`${api}/notes`);
    const other = backend.expectOne('https://elsewhere.example/file');
    expect(own.request.headers.get('Authorization')).toBe('Bearer access-1');
    expect(other.request.headers.has('Authorization')).toBe(false);
    own.flush(null);
    other.flush(null);
  });

  it('refreshes once for concurrent requests and keeps the rotated token', async () => {
    await signIn(0); // already expired
    const seen: string[] = [];
    http.get(`${api}/notes`).subscribe(() => seen.push('notes'));
    http.get(`${api}/documents`).subscribe(() => seen.push('documents'));
    await tick();

    const refresh = backend.expectOne(`${api}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
    refresh.flush(ok(tokens(2)));
    await tick();

    for (const path of ['notes', 'documents']) {
      const request = backend.expectOne(`${api}/${path}`);
      expect(request.request.headers.get('Authorization')).toBe('Bearer access-2');
      request.flush(null);
    }
    expect(seen).toEqual(['notes', 'documents']);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-2');
  });

  it('retries once when a live token is rejected', async () => {
    await signIn();
    let result: unknown;
    http.get(`${api}/notes`).subscribe((value) => (result = value));
    backend.expectOne(`${api}/notes`).flush(denied, { status: 401, statusText: 'Unauthorized' });
    await tick();
    backend.expectOne(`${api}/auth/refresh`).flush(ok(tokens(2)));
    await tick();
    backend.expectOne(`${api}/notes`).flush({ fine: true });
    expect(result).toEqual({ fine: true });
  });

  it('forgets the session when the refresh token is refused', async () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'dead');
    const restored = auth.restore();
    await tick();
    backend
      .expectOne(`${api}/auth/refresh`)
      .flush(denied, { status: 401, statusText: 'Unauthorized' });
    await restored;
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('keeps the refresh token when the server is unreachable', async () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'good');
    const restored = auth.restore();
    await tick();
    backend.expectOne(`${api}/auth/refresh`).error(new ProgressEvent('error'));
    await restored;
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('good');
  });
});
