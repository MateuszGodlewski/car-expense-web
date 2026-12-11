import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BreakpointObserver } from '@angular/cdk/layout';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { VehicleContextService } from '../state/vehicle-context.service';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  let fixture: ComponentFixture<ShellComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ShellComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              auth: { login: 'Login', logout: 'Logout' },
              navigation: {
                dashboard: 'Dashboard',
                expenses: 'Expenses',
                garage: 'Garage',
                reminders: 'Reminders'
              },
              shell: {
                toggleNavigation: 'Toggle navigation',
                vehicle: 'Vehicle'
              }
            }
          },
          translocoConfig: {
            defaultLang: 'en'
          }
        })
      ],
      providers: [
        provideRouter([]),
        {
          provide: BreakpointObserver,
          useValue: {
            observe: () => of({ matches: false })
          }
        },
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: signal(false),
            userName: signal(''),
            login: vi.fn(),
            logout: vi.fn()
          }
        },
        {
          provide: VehicleContextService,
          useValue: {
            vehicles: signal([]),
            selectedVehicleId: signal(null),
            loading: signal(false),
            loadVehicles: vi.fn(),
            selectVehicle: vi.fn()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
  });

  it('renders the application title', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('CarExpense');
  });
});
