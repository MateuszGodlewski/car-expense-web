import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoTestingModule } from '@jsverse/transloco';

import { VehicleResponse, VehicleResponseFuelTypeEnum } from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { GarageComponent } from './garage.component';

describe('GarageComponent', () => {
  let fixture: ComponentFixture<GarageComponent>;
  let dialog: { open: ReturnType<typeof vi.fn> };

  const vehicles = signal<VehicleResponse[]>([
    {
      id: 'vehicle-1',
      make: 'Toyota',
      model: 'Corolla',
      productionYear: 2020,
      licensePlate: 'ABC 123',
      fuelType: VehicleResponseFuelTypeEnum.Petrol,
      initialOdometerKm: 12000
    }
  ]);
  const selectedVehicleId = signal<string | null>('vehicle-1');

  beforeEach(async () => {
    dialog = {
      open: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [
        GarageComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              garage: {
                active: 'Active',
                addVehicle: 'Add Vehicle',
                description: 'Manage your vehicles.',
                emptyDescription: 'Add your first vehicle.',
                emptyTitle: 'Your garage is empty',
                fuelType: 'Fuel type',
                fuelTypes: { PETROL: 'Petrol' },
                initialOdometer: 'Initial odometer',
                licensePlate: 'License plate',
                loading: 'Loading vehicles...',
                notSet: 'Not set',
                select: 'Select',
                title: 'Garage'
              }
            }
          },
          translocoConfig: {
            defaultLang: 'en'
          }
        })
      ],
      providers: [
        {
          provide: VehicleContextService,
          useValue: {
            vehicles,
            selectedVehicleId,
            loading: signal(false),
            selectVehicle: vi.fn()
          }
        },
        {
          provide: MatDialog,
          useValue: dialog
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GarageComponent);
    fixture.detectChanges();
  });

  it('renders the vehicle card and active badge', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Toyota Corolla');
    expect(element.textContent).toContain('ABC 123');
    expect(element.textContent).toContain('en.garage.active');
  });

  it('opens the add vehicle dialog', () => {
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[mat-flat-button]'
    );

    button?.click();

    expect(dialog.open).toHaveBeenCalledOnce();
  });
});
