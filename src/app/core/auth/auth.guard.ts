import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { map, tap } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const oidcSecurityService = inject(OidcSecurityService);

  return oidcSecurityService.checkAuth().pipe(
    tap(({ isAuthenticated }) => {
      if (!isAuthenticated) {
        oidcSecurityService.authorize();
      }
    }),
    map(({ isAuthenticated }) => isAuthenticated)
  );
};
