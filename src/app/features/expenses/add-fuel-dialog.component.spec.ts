import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';

import {
  CreateFuelRequest,
  CreatedFuelResponse,
  FuelControllerService
} from '../../core/api';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';

describe('AddFuelDialogComponent', () => {
  let fixture: ComponentFixture<AddFuelDialogComponent>;
  let component: AddFuelDialogComponent;
  let createFuel: ReturnType<
    typeof vi.fn<
      (vehicleId: string, request: CreateFuelRequest) => Observable<CreatedFuelResponse>
    >
  >;
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    createFuel = vi.fn(() => of({ expenseId: 'expense-1' }));
    dialogRef = { close: vi.fn() };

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
                totalCost: 'Total Cost'
              },
              validation: { positive: 'Enter a positive value.' }
            }
          },
          translocoConfig: { defaultLang: 'en' }
        })
      ],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { vehicleId: 'vehicle-1', initialOdometerKm: 12000 }
        },
        {
          provide: MatDialogRef,
          useValue: dialogRef
        },
        {
          provide: FuelControllerService,
          useValue: { create1: createFuel }
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() }
        }
      ]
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

    expect(component.form.invalid).toBe(true);
    expect(component.form.controls.liters.hasError('min')).toBe(true);
    expect(component.form.controls.pricePerLiter.hasError('min')).toBe(true);
  });

  it('submits a typed fuel entry and closes with success', () => {
    component.form.setValue({
      date: '2026-12-11',
      odometerKm: 12500,
      liters: 40,
      pricePerLiter: 6.25,
      fullTank: true,
      stationName: 'Test Station',
      notes: 'Road trip'
    });

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    expect(createFuel).toHaveBeenCalledWith('vehicle-1', {
      date: '2026-12-11',
      amount: 250,
      odometerKm: 12500,
      title: 'en.expenses.fuelEntryTitle',
      notes: 'Road trip',
      liters: 40,
      pricePerLiter: 6.25,
      fullTank: true,
      stationName: 'Test Station'
    });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });
});
