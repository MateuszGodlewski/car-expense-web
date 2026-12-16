import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'INTERNAL_ERROR';

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  timestamp?: string;
  status: number;
  error?: string;
  code?: ApiErrorCode;
  message: string;
  path?: string;
  fieldErrors: ApiFieldError[];
}

export class ApiErrorException extends Error implements ApiError {
  readonly timestamp?: string;
  readonly status: number;
  readonly error?: string;
  readonly code?: ApiErrorCode;
  readonly path?: string;
  readonly fieldErrors: ApiFieldError[];

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiErrorException';
    this.timestamp = error.timestamp;
    this.status = error.status;
    this.error = error.error;
    this.code = error.code;
    this.path = error.path;
    this.fieldErrors = error.fieldErrors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return (
    error instanceof ApiErrorException ||
    (typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      typeof error.status === 'number' &&
      'message' in error &&
      typeof error.message === 'string' &&
      'fieldErrors' in error &&
      Array.isArray(error.fieldErrors))
  );
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  return isApiError(error) && error.message.trim() ? error.message : fallback;
}

export function applyApiFieldErrors(form: FormGroup, error: unknown): void {
  if (!isApiError(error)) {
    return;
  }

  for (const fieldError of error.fieldErrors) {
    const fieldName = fieldError.field.split('.').at(-1);
    const control = fieldName ? form.get(fieldName) : null;
    if (!control) {
      continue;
    }

    control.setErrors({ ...control.errors, server: fieldError.message });
    control.markAsTouched();
  }
}

export function parseApiErrorBody(error: HttpErrorResponse, fallback: string): ApiErrorException {
  const body = error.error;
  if (
    body &&
    typeof body === 'object' &&
    typeof body.status === 'number' &&
    typeof body.message === 'string' &&
    Array.isArray(body.fieldErrors)
  ) {
    return new ApiErrorException({
      timestamp: typeof body.timestamp === 'string' ? body.timestamp : undefined,
      status: body.status,
      error: typeof body.error === 'string' ? body.error : undefined,
      code: isApiErrorCode(body.code) ? body.code : undefined,
      message: body.message,
      path: typeof body.path === 'string' ? body.path : undefined,
      fieldErrors: body.fieldErrors.filter(isApiFieldError)
    });
  }

  return new ApiErrorException({
    status: error.status,
    message: fallback,
    fieldErrors: []
  });
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return (
    value === 'VALIDATION_FAILED' ||
    value === 'NOT_FOUND' ||
    value === 'CONFLICT' ||
    value === 'UNAUTHORIZED' ||
    value === 'FORBIDDEN' ||
    value === 'INTERNAL_ERROR'
  );
}

function isApiFieldError(value: unknown): value is ApiFieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}
