import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import {
  AnalyticsControllerService,
  ReminderControllerService,
  VehicleResponse
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ThemeService } from '../../core/theme/theme.service';
import { DashboardComponent } from './dashboard.component';

vi.mock('chart.js', () => {
  class MockChart {
    static register = vi.fn();
    destroy = vi.fn();
  }

  return {
    ArcElement: class {},
    BarController: class {},
    BarElement: class {},
    CategoryScale: class {},
    Chart: MockChart,
    DoughnutController: class {},
    Legend: class {},
    LinearScale: class {},
    Tooltip: class {}
  };
});

describe('DashboardComponent', () => {
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    const selectedVehicle = signal<VehicleResponse | null>({
      id: 'vehicle-1',
      make: 'Toyota',
      model: 'Corolla',
      currency: 'PLN'
    });

    await TestBed.configureTestingModule({
      imports: [
        DashboardComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              dashboard: {
                averageConsumption: 'Average fuel consumption',
                categoryBreakdown: 'Cost breakdown',
                costPer100Km: 'Cost per 100 km',
                description: 'Track your TCO.',
                distanceUnavailable: 'Distance unavailable.',
                loading: 'Loading...',
                monthlyBreakdown: 'Monthly expenses',
                monthlyExpenses: 'Monthly expenses',
                title: 'Dashboard',
                totalCost: 'Total cost',
                trackedDistance: 'Tracked distance',
                upcomingReminders: 'Upcoming reminders'
              },
              reminders: {
                statuses: {
                  UPCOMING: 'Upcoming',
                  OVERDUE: 'Overdue',
                  COMPLETED: 'Completed'
                }
              }
            }
          },
          translocoConfig: { defaultLang: 'en' }
        })
      ],
      providers: [
        provideRouter([]),
        {
          provide: VehicleContextService,
          useValue: {
            selectedVehicleId: signal('vehicle-1'),
            selectedVehicle
          }
        },
        {
          provide: AnalyticsControllerService,
          useValue: {
            summary: vi.fn(() =>
              of({
                totalCost: 12500,
                costPerKm: 0.55,
                costPer100Km: 55,
                averageConsumptionPer100Km: 6.25,
                averagePricePerLiter: 6.4,
                categories: [
                  { category: 'FUEL', amount: 5000 },
                  { category: 'MAINTENANCE', amount: 7500 }
                ]
              })
            ),
            monthly: vi.fn(() =>
              of([
                { month: '2026-11', amount: 1200 },
                { month: '2026-12', amount: 1500 }
              ])
            )
          }
        },
        {
          provide: ReminderControllerService,
          useValue: {
            list: vi.fn(() =>
              of([
                {
                  id: 'reminder-1',
                  title: 'Insurance renewal',
                  dueDate: '2026-12-25',
                  dueOdometerKm: 20000,
                  status: 'UPCOMING'
                }
              ])
            )
          }
        },
        {
          provide: ThemeService,
          useValue: {
            isDark: signal(false)
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
  });

  it('renders the analytics KPI values', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('12,500.00');
    expect(element.textContent).toContain('55.00');
    expect(element.textContent).toContain('6.25 l/100km');
    expect(element.textContent).toContain('Insurance renewal');
    expect(element.textContent).toContain('2026-12-25');
    expect(element.textContent).toContain('20,000 km');
    expect(element.textContent).toContain('en.dashboard.dueDate');
    expect(element.textContent).toContain('en.dashboard.dueOdometer');
    const icons = Array.from(element.querySelectorAll('mat-icon')).map((icon) =>
      icon.textContent?.trim()
    );
    expect(icons).toContain('calendar_today');
    expect(icons).toContain('speed');
  });
});
