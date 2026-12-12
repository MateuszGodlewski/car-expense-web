import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { TranslocoTestingModule } from '@jsverse/transloco';

import { ExpenseResponseCategoryEnum, FuelHistoryItem } from '../../core/api';
import {
  ExpenseDetailDialogComponent,
  ExpenseDetailDialogData,
} from './expense-detail-dialog.component';

describe('ExpenseDetailDialogComponent', () => {
  async function createFixture(data: ExpenseDetailDialogData): Promise<{
    fixture: ComponentFixture<ExpenseDetailDialogComponent>;
    close: ReturnType<typeof vi.fn>;
  }> {
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [
        ExpenseDetailDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { close: 'Close' },
              expenses: {
                amount: 'Amount',
                category: 'Category',
                categories: { FUEL: 'Fuel', MAINTENANCE: 'Maintenance' },
                consumption: 'Consumption',
                date: 'Date',
                entryDetails: 'Entry details',
                fullTank: 'Full tank',
                fullTankNo: 'No',
                fullTankYes: 'Yes',
                fuelEntryTitle: 'Fuel',
                liters: 'Liters',
                notes: 'Notes',
                odometer: 'Odometer',
                pricePerLiter: 'Price per liter',
                replacedParts: 'Replaced parts',
                station: 'Station',
                titleColumn: 'Title',
                warrantyUntil: 'Warranty until',
                workshop: 'Workshop',
              },
            },
          },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ExpenseDetailDialogComponent);
    fixture.detectChanges();
    return { fixture, close };
  }

  it('displays general and maintenance expense details', async () => {
    const { fixture } = await createFixture({
      type: 'expense',
      currency: 'PLN',
      entry: {
        category: ExpenseResponseCategoryEnum.Maintenance,
        title: 'Oil service',
        expenseDate: '2026-12-12',
        amount: 450,
        odometerKm: 160000,
        notes: 'Annual service',
        maintenance: {
          workshopName: 'North Garage',
          replacedParts: 'Oil filter',
          warrantyUntil: '2027-12-12',
        },
      },
    });

    const text = ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('Oil service');
    expect(text).toContain('en.expenses.categories.MAINTENANCE');
    expect(text).toContain('450.00');
    expect(text).toContain('PLN');
    expect(text).toContain('160,000 km');
    expect(text).toContain('Annual service');
    expect(text).toContain('North Garage');
    expect(text).toContain('Oil filter');
    expect(text).toContain('2027');
  });

  it('displays fuel-specific metrics and full-tank status', async () => {
    const fuelEntry: FuelHistoryItem = {
      date: '2026-12-12',
      amount: 275.83,
      odometerKm: 165000,
      liters: 42.5,
      pricePerLiter: 6.49,
      fullTank: false,
      stationName: 'Central Station',
      consumptionPer100Km: 6.8,
      costPer100Km: 42.7,
    };
    const { fixture } = await createFixture({
      type: 'fuel',
      currency: 'PLN',
      notes: 'Fuel receipt note',
      entry: fuelEntry,
    });

    const text = ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('en.expenses.fuelEntryTitle');
    expect(text).toContain('275.83 PLN');
    expect(text).toContain('42.5');
    expect(text).toContain('6.49 PLN/L');
    expect(text).toContain('en.expenses.fullTankNo');
    expect(text).toContain('6.80 l/100km');
    expect(text).toContain('42.70 PLN/100 km');
    expect(text).toContain('Central Station');
    expect(text).toContain('Fuel receipt note');
  });

  it('returns an edit action when Edit is selected', async () => {
    const { fixture, close } = await createFixture({
      type: 'fuel',
      currency: 'PLN',
      entry: { expenseId: 'fuel-1', liters: 42 },
    });

    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((button) => button.textContent?.includes('en.expenses.editEntry'))
      ?.click();

    expect(close).toHaveBeenCalledWith('edit');
  });
});
