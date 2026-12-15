import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { switchMap, take } from 'rxjs';

import { RUNTIME_CONFIG } from '../config/runtime-config';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const runtimeConfig = inject(RUNTIME_CONFIG);

  if (!request.url.startsWith(runtimeConfig.apiBaseUrl)) {
    return next(request);
  }

  const oidcSecurityService = inject(OidcSecurityService);

  return oidcSecurityService.getAccessToken().pipe(
    take(1),
    switchMap((accessToken) =>
      next(
        accessToken
          ? request.clone({
              setHeaders: {
                Authorization: `Bearer ${accessToken}`
              }
            })
          : request
      )
    )
  );
};
