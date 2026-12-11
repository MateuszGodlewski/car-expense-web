import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import { FuelControllerService } from '../../core/api';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';

describe('AddFuelDialogComponent', () => {
  let fixture: ComponentFixture<AddFuelDialogComponent>;
  let component: AddFuelDialogComponent;

  beforeEach(async () => {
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
          useValue: { close: vi.fn() }
        },
        {
          provide: FuelControllerService,
          useValue: { create1: vi.fn(() => of({ expenseId: 'expense-1' })) }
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
});
