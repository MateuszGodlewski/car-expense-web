import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';

import { VehicleContextService } from '../../core/state/vehicle-context.service';
import {
  CreateFuelRequest,
  CreatedFuelResponse,
  FuelEntryControllerService,
  FuelHistoryItem,
  FuelService,
} from '../../core/api';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';

describe('AddFuelDialogComponent', () => {
  let fixture: ComponentFixture<AddFuelDialogComponent>;
  let component: AddFuelDialogComponent;
  let createFuel: ReturnType<
    typeof vi.fn<(vehicleId: string, request: CreateFuelRequest) => Observable<CreatedFuelResponse>>
  >;
  let dialogRef: { close: ReturnType<typeof vi.fn> };
  let dialogData: {
    vehicleId: string;
    initialOdometerKm: number;
    entry?: FuelHistoryItem;
    notes?: string;
  };
  let updateFuel: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createFuel = vi.fn(() => of({ expenseId: 'expense-1' }));
    dialogRef = { close: vi.fn() };
    dialogData = { vehicleId: 'vehicle-1', initialOdometerKm: 12000 };
    updateFuel = vi.fn(() => of({ id: 'fuel-1' }));

    await TestBed.configureTestingModule({
      imports: [
        AddFuelDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { cancel: 'Cancel', close: 'Close' },
              expenses: {
                addFuelEntry: 'Add Fuel Entry',
                date: 'Date',
                fuelEntryTitle: 'Fuel',
                fullTank: 'Full tank',
                liters: 'Liters',
                notes: 'Notes',
                odometer: 'Odometer',
                pricePerLiter: 'Price per liter',
                saveFuelEntry: 'Save Fuel Entry',
                station: 'Station',
                totalCost: 'Total Cost',
              },
              validation: {
                nonNegative: 'Must be greater than or equal to 0.',
                positive: 'Enter a positive value.',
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
          useValue: dialogData,
        },
        {
          provide: MatDialogRef,
          useValue: dialogRef,
        },
        {
          provide: FuelService,
          useValue: { create1: createFuel },
        },
        {
          provide: FuelEntryControllerService,
          useValue: { update2: updateFuel },
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() },
        },
        {
          provide: VehicleContextService,
          useValue: {
            selectedVehicle: vi.fn(() => ({ currency: 'USD' })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddFuelDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('calculates total cost from liters and price per liter', () => {
    component.form.controls.liters.setValue(40);
    component.form.controls.pricePerLiter.setValue(6.25);
    fixture.detectChanges();

    expect(component.totalCost()).toBe(250);
  });

  it('requires positive liters and price per liter', () => {
    component.form.controls.liters.setValue(0);
    component.form.controls.pricePerLiter.setValue(-1);
    component.form.controls.fullTank.setValue(false);

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.liters.hasError('min')).toBe(true);
    expect(component.form.controls.pricePerLiter.hasError('min')).toBe(true);
    expect(component.form.controls.fullTank.valid).toBe(true);
  });

  it('displays validation messages and the active vehicle currency', () => {
    component.form.controls.odometerKm.setValue(-1);
    component.form.controls.liters.setValue(0);
    component.form.controls.pricePerLiter.setValue(null);
    component.form.markAllAsTouched();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('en.validation.nonNegative');
    expect(element.textContent).toContain('en.validation.positive');
    expect(element.textContent).toContain('en.validation.required');
    expect(element.textContent).toContain('USD');
  });

  it('submits a typed fuel entry and closes with success', () => {
    component.form.setValue({
      date: '2026-12-11',
      odometerKm: 12500,
      liters: 40,
      pricePerLiter: 6.25,
      fullTank: true,
      stationName: 'Test Station',
      notes: 'Road trip',
    });

    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(createFuel).toHaveBeenCalledWith('vehicle-1', {
      date: '2026-12-11',
      amount: 250,
      odometerKm: 12500,
      title: 'en.expenses.fuelEntryTitle',
      notes: 'Road trip',
      liters: 40,
      pricePerLiter: 6.25,
      fullTank: true,
      stationName: 'Test Station',
    });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('updates an existing fuel entry using the generated PUT request shape', () => {
    dialogData.entry = {
      expenseId: 'fuel-1',
      date: '2026-12-11',
      odometerKm: 12500,
      liters: 40,
      pricePerLiter: 6.25,
      fullTank: true,
      stationName: 'Test Station',
    };
    dialogData.notes = 'Previous note';
    const editFixture = TestBed.createComponent(AddFuelDialogComponent);
    const editComponent = editFixture.componentInstance;
    editFixture.detectChanges();
    editComponent.form.setValue({
      date: '2026-12-12',
      odometerKm: 12600,
      liters: 42,
      pricePerLiter: 6.5,
      fullTank: false,
      stationName: 'New Station',
      notes: 'Updated note',
    });

    editFixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(updateFuel).toHaveBeenCalledWith('fuel-1', {
      expenseDate: '2026-12-12',
      odometerKm: 12600,
      liters: 42,
      pricePerLiter: 6.5,
      isFullTank: false,
      stationName: 'New Station',
      notes: 'Updated note',
    });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });
});
