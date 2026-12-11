import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';

import { VehiclesService } from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddVehicleDialogComponent } from './add-vehicle-dialog.component';

describe('AddVehicleDialogComponent', () => {
  let fixture: ComponentFixture<AddVehicleDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        AddVehicleDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { cancel: 'Cancel', close: 'Close' },
              garage: {
                addVehicle: 'Add Vehicle',
                currency: 'Currency',
                fuelType: 'Fuel type',
                fuelTypes: {
                  PETROL: 'Petrol',
                  DIESEL: 'Diesel',
                  LPG: 'LPG',
                  CNG: 'CNG',
                  HYBRID: 'Hybrid',
                  ELECTRIC: 'Electric'
                },
                initialOdometer: 'Initial odometer',
                licensePlate: 'License plate',
                make: 'Make',
                model: 'Model',
                productionYear: 'Production year'
              },
              validation: {
                currency: 'Invalid currency.',
                required: 'Required.'
              }
            }
          },
          translocoConfig: { defaultLang: 'en' }
        })
      ],
      providers: [
        {
          provide: MatDialogRef,
          useValue: { close: vi.fn() }
        },
        {
          provide: VehiclesService,
          useValue: { createVehicle: vi.fn() }
        },
        {
          provide: VehicleContextService,
          useValue: { addVehicleToState: vi.fn() }
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AddVehicleDialogComponent);
    fixture.detectChanges();
  });

  it('renders every form control without a Material form-field error', () => {
    const controls = fixture.nativeElement.querySelectorAll(
      'input[matInput], mat-select[formControlName]'
    );

    expect(controls).toHaveLength(7);
  });
});
