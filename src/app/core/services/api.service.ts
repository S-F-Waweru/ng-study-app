import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, map, throwError, timeout } from 'rxjs';
import { ApiResponse } from '../models/api-responce.models';
import { environment } from '../../../environments/environment';

/** Extra options for endpoint calls that need behaviour beyond the defaults. */
export interface ApiRequestOptions {
  /** Abort the request after this many milliseconds (chat replies can take minutes server-side). */
  timeoutMs?: number;
}

/**
 * Normalised failure for every API call. Carries the HTTP status so callers can
 * branch on cases like 409 (chat scope emptied) without string matching.
 */
export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly errors?: Record<string, string[]> | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string>): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params })
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  post<T>(path: string, body: unknown, options?: ApiRequestOptions): Observable<T> {
    return this.withTimeout(
      this.http
        .post<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
        .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err))),
      options?.timeoutMs,
    );
  }

  put<T>(path: string, body: unknown, options?: ApiRequestOptions): Observable<T> {
    return this.withTimeout(
      this.http
        .put<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
        .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err))),
      options?.timeoutMs,
    );
  }

  delete<T>(path: string): Observable<T> {
    return this.http
      .delete<ApiResponse<T>>(`${this.baseUrl}${path}`)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  // multipart form-data upload — Document module needs this, distinct from the JSON methods above
  postForm<T>(path: string, formData: FormData): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${path}`, formData)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  private withTimeout<T>(request$: Observable<T>, timeoutMs?: number): Observable<T> {
    if (!timeoutMs) return request$;

    return request$.pipe(
      timeout(timeoutMs),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError(() => new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
        }
        return throwError(() => error);
      }),
    );
  }

  private unwrap<T>(response: ApiResponse<T>): T {
    if (!response) {
      return undefined as T; // 204 No Content — no body to unwrap
    }
    if (!response.isSuccess) {
      throw new ApiError(response.statusCode, response.message ?? 'Request failed', response.errors);
    }
    return response.data as T;
  }

  /** For failures whose body is not our envelope: no connection, proxy errors, bare 401/403. */
  private fallbackMessage(status: number): string {
    switch (status) {
      case 0:
        return "Can't reach the server. Check your connection and try again.";
      case 403:
        return "You don't have access to this.";
      case 413:
        return 'That file is too large.';
      default:
        return 'Something went wrong. Try again in a moment.';
    }
  }

  private handleError(error: unknown) {
    // an ApiError thrown by unwrap() must not be re-wrapped
    if (error instanceof ApiError) {
      return throwError(() => error);
    }
    if (error instanceof HttpErrorResponse) {
      // backend validation/error responses still arrive as ApiResponse<T> in the body even on non-2xx status
      const body = error.error as ApiResponse<unknown> | undefined;
      const message = body?.message ?? this.fallbackMessage(error.status);
      return throwError(() => new ApiError(error.status, message, body?.errors));
    }
    return throwError(() => (error instanceof Error ? error : new Error('Unexpected network error')));
  }
}
