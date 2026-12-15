import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { catchError, throwError } from 'rxjs';

import { parseApiErrorBody } from './api-error';

export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const transloco = inject(TranslocoService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      return throwError(() =>
        parseApiErrorBody(error, transloco.translate('common.genericApiError'))
      );
    })
  );
};
