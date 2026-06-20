export type ApiErrorCode =
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "INTERNAL_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "EMAIL_ALREADY_EXISTS"
  | "CODE_ALREADY_EXISTS"
  | "NAME_ALREADY_EXISTS"
  | "INVALID_CREDENTIALS";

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

export function forbidden(message: string): never {
  throw new ApiError(403, "FORBIDDEN", message);
}

export function unauthorized(
  code: "UNAUTHORIZED" | "INVALID_CREDENTIALS",
  message: string,
): never {
  throw new ApiError(401, code, message);
}

export function conflict(
  code: "EMAIL_ALREADY_EXISTS" | "CODE_ALREADY_EXISTS" | "NAME_ALREADY_EXISTS",
  message: string,
): never {
  throw new ApiError(409, code, message);
}
