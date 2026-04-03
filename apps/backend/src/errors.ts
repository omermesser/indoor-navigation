export type ApiErrorCode = "BAD_REQUEST" | "NOT_FOUND" | "INTERNAL_ERROR";

export class ApiError extends Error {
  statusCode: number;
  code: ApiErrorCode;

  constructor(statusCode: number, code: ApiErrorCode, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function badRequest(message: string): never {
  throw new ApiError(400, "BAD_REQUEST", message);
}

export function notFound(message: string): never {
  throw new ApiError(404, "NOT_FOUND", message);
}
