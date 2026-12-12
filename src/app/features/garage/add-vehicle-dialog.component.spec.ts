import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import { VehiclesService } from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddVehicleDialogComponent } from './add-vehicle-dialog.component';

describe('AddVehicleDialogComponent', () => {
  let fixture: ComponentFixture<AddVehicleDialogComponent>;
  let updateVehicle: ReturnType<typeof vi.fn>;
  let updateVehicleInState: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    updateVehicle = vi.fn(() =>
      of({
        id: 'vehicle-1',
        make: 'Toyota',
        model: 'Corolla',
        productionYear: 2020,
        fuelType: 'PETROL',
        currency: 'PLN',
        initialOdometerKm: 12000,
      }),
    );
    updateVehicleInState = vi.fn();

    await TestBed.configureTestingModule({
      imports: [
        AddVehicleDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { cancel: 'Cancel' },
              garage: {
                addVehicle: 'Add Vehicle',
                currency: 'Currency',
                fuelType: 'Fuel type',
                fuelTypes: { PETROL: 'Petrol' },
                initialOdometer: 'Initial odometer',
                initialOdometerInvalid: 'Odometer reading must be greater than or equal to 0.',
                licensePlate: 'License plate',
                make: 'Make',
                model: 'Model',
                productionYear: 'Production year',
              },
              validation: {
                currency: 'Enter a three-letter currency code.',
                nonNegative: 'Must be greater than or equal to 0.',
                required: 'Required.',
              },
            },
          },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            vehicle: {
              id: 'vehicle-1',
              make: 'Toyota',
              model: 'Corolla',
              productionYear: 2020,
              fuelType: 'PETROL',
              currency: 'PLN',
              initialOdometerKm: 12000,
            },
          },
        },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
        { provide: VehiclesService, useValue: { createVehicle: vi.fn(), updateVehicle } },
        {
          provide: VehicleContextService,
          useValue: { addVehicleToState: vi.fn(), updateVehicleInState },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddVehicleDialogComponent);
    fixture.detectChanges();
  });

  it('normalizes lowercase currency input before validating and submitting', () => {
    const currencyInput = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '[formcontrolname="currency"]',
    );
    if (!currencyInput) {
      throw new Error('Currency input was not rendered.');
    }

    currencyInput.value = 'pln';
    currencyInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(currencyInput.value).toBe('PLN');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'Enter a three-letter currency code.',
    );
  });

  it('rejects a negative initial odometer and displays its validation message', () => {
    const element = fixture.nativeElement as HTMLElement;
    const odometer = element.querySelector<HTMLInputElement>(
      '[formcontrolname="initialOdometerKm"]',
    );
    if (!odometer) {
      throw new Error('Initial odometer input was not rendered.');
    }

    odometer.value = '-1';
    odometer.dispatchEvent(new Event('input', { bubbles: true }));
    element
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(element.textContent).toContain('en.garage.initialOdometerInvalid');
  });

  it('updates the existing vehicle and replaces it in vehicle context state', () => {
    (fixture.nativeElement as HTMLElement)
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(updateVehicle).toHaveBeenCalledWith(
      'vehicle-1',
      expect.objectContaining({
        make: 'Toyota',
        model: 'Corolla',
        currency: 'PLN',
        initialOdometerKm: 12000,
      }),
    );
    expect(updateVehicleInState).toHaveBeenCalledWith(expect.objectContaining({ id: 'vehicle-1' }));
  });
});
