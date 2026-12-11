import { computed, inject, Injectable, Signal } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';

interface UserData {
  preferred_username?: unknown;
  name?: unknown;
  email?: unknown;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly oidcSecurityService = inject(OidcSecurityService);

  readonly isAuthenticated: Signal<boolean> = computed(
    () => this.oidcSecurityService.authenticated().isAuthenticated
  );

  readonly userName: Signal<string> = computed(() => {
    const userData = this.oidcSecurityService.userData().userData;

    if (!userData || typeof userData !== 'object') {
      return '';
    }

    const { preferred_username, name, email } = userData as UserData;

    return this.getString(preferred_username) || this.getString(name) || this.getString(email);
  });

  login(): void {
    this.oidcSecurityService.authorize();
  }

  logout(): void {
    this.oidcSecurityService.logoff().subscribe();
  }

  private getString(value: unknown): string {
    return typeof value === 'string' ? value : '';
  }
}
