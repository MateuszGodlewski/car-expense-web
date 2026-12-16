import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideTransloco } from '@jsverse/transloco';
import { OidcSecurityService, provideAuth } from 'angular-auth-oidc-client';

import { provideApi } from './core/api';
import { apiErrorInterceptor } from './core/api-error.interceptor';
import { authInterceptor } from './core/auth/auth.interceptor';
import { RUNTIME_CONFIG, RuntimeConfig } from './core/config/runtime-config';
import { routes } from './app.routes';
import { TranslocoHttpLoader } from './transloco-loader';

export function createAppConfig(runtimeConfig: RuntimeConfig): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(routes),
      provideHttpClient(withFetch(), withInterceptors([authInterceptor, apiErrorInterceptor])),
      provideTransloco({
        config: {
          availableLangs: ['en', 'pl'],
          defaultLang: 'pl',
          reRenderOnLangChange: true
        },
        loader: TranslocoHttpLoader
      }),
      { provide: RUNTIME_CONFIG, useValue: runtimeConfig },
      provideApi(runtimeConfig.apiBaseUrl),
      provideAuth({
        config: {
          ...runtimeConfig.oidc,
          redirectUrl: window.location.origin,
          postLogoutRedirectUri: window.location.origin
        }
      }),
      provideAppInitializer(() => inject(OidcSecurityService).checkAuth())
    ]
  };
}
