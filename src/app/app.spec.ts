import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { of } from 'rxjs';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        App,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              app: { addExpense: 'Add Expense' },
              auth: { login: 'Login', logout: 'Logout' }
            }
          },
          translocoConfig: {
            defaultLang: 'en'
          }
        })
      ],
      providers: [
        {
          provide: OidcSecurityService,
          useValue: {
            authenticated: signal({ isAuthenticated: false, allConfigsAuthenticated: [] }),
            userData: signal({ userData: {}, allUserData: [] }),
            authorize: () => undefined,
            logoff: () => of(undefined)
          }
        }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('CarExpense');
  });
});
