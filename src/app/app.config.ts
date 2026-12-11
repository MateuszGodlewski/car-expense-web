import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideTransloco } from '@jsverse/transloco';
import { OidcSecurityService, provideAuth } from 'angular-auth-oidc-client';

import { environment } from '../environments/environment';
import { provideApi } from './core/api';
import { authInterceptor } from './core/auth/auth.interceptor';
import { routes } from './app.routes';
import { TranslocoHttpLoader } from './transloco-loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    provideTransloco({
      config: {
        availableLangs: ['en', 'pl'],
        defaultLang: 'pl',
        reRenderOnLangChange: true
      },
      loader: TranslocoHttpLoader
    }),
    provideApi(environment.apiBaseUrl),
    provideAuth({
      config: {
        ...environment.oidc,
        redirectUrl: window.location.origin,
        postLogoutRedirectUri: window.location.origin
      }
    }),
    provideAppInitializer(() => inject(OidcSecurityService).checkAuth())
  ]
};
