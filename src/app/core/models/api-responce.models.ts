export interface ApiResponse<T> {
  isSuccess: boolean;
  statusCode: number;
  data: T | null;
  message: string | null;
  errors: Record<string, string[]> | null;
}
