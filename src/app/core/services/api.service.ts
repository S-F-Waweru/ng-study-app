import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiResponse } from '../models/api-responce.models';
import { environment } from '../../../environments/environment';


@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  get<T>(path: string, params?: Record<string, string>): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params })
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => this.unwrap(res)), catchError(err => this.handleError(err)));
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

  private unwrap<T>(response: ApiResponse<T>): T {
    if (!response) {
      return undefined as T; // 204 No Content — no body to unwrap
    }
    if (!response.isSuccess) {
      throw new Error(response.message ?? 'Request failed');
    }
    return response.data as T;
  }

  private handleError(error: HttpErrorResponse) {
    // backend validation/error responses still arrive as ApiResponse<T> in the body even on non-2xx status
    const body = error.error as ApiResponse<unknown> | undefined;
    const message = body?.message ?? error.message ?? 'Unexpected network error';
    return throwError(() => new Error(message));
  }
}
