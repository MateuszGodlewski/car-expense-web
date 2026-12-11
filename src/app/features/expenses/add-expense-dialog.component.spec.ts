import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';

import {
  CreateExpenseRequest,
  CreateExpenseRequestCategoryEnum,
  ExpenseControllerService,
  ExpenseResponse
} from '../../core/api';
import { AddExpenseDialogComponent } from './add-expense-dialog.component';

describe('AddExpenseDialogComponent', () => {
  let fixture: ComponentFixture<AddExpenseDialogComponent>;
  let component: AddExpenseDialogComponent;
  let createExpense: ReturnType<
    typeof vi.fn<
      (vehicleId: string, request: CreateExpenseRequest) => Observable<ExpenseResponse>
    >
  >;
  let dialogRef: { close: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    createExpense = vi.fn(() => of({ id: 'expense-1' }));
    dialogRef = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [
        AddExpenseDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { cancel: 'Cancel', close: 'Close' },
              expenses: {
                addExpense: 'Add Expense',
                amount: 'Amount',
                category: 'Category',
                categories: {
                  MAINTENANCE: 'Maintenance',
                  INSURANCE: 'Insurance',
                  TAX: 'Tax',
                  INSPECTION: 'Inspection',
                  OTHER: 'Other'
                },
                date: 'Date',
                notes: 'Notes',
                odometer: 'Odometer',
                replacedParts: 'Replaced parts',
                saveExpense: 'Save Expense',
                title: 'Title',
                warrantyUntil: 'Warranty until',
                workshop: 'Workshop'
              },
              validation: {
                positive: 'Enter a positive value.',
                required: 'Required.'
              }
            }
          },
          translocoConfig: { defaultLang: 'en' }
        })
      ],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: { vehicleId: 'vehicle-1' }
        },
        {
          provide: MatDialogRef,
          useValue: dialogRef
        },
        {
          provide: ExpenseControllerService,
          useValue: { create2: createExpense }
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AddExpenseDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('sends conditional maintenance fields for a maintenance expense', () => {
    component.form.setValue({
      category: CreateExpenseRequestCategoryEnum.Maintenance,
      title: 'Oil & filter change',
      expenseDate: '2026-12-11',
      amount: 450,
      odometerKm: 12500,
      notes: 'Annual service',
      workshopName: 'Local Garage',
      replacedParts: 'Oil filter',
      warrantyUntil: '2027-12-11'
    });

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    expect(createExpense).toHaveBeenCalledWith('vehicle-1', {
      category: CreateExpenseRequestCategoryEnum.Maintenance,
      title: 'Oil & filter change',
      expenseDate: '2026-12-11',
      amount: 450,
      odometerKm: 12500,
      notes: 'Annual service',
      maintenance: {
        workshopName: 'Local Garage',
        replacedParts: 'Oil filter',
        warrantyUntil: '2027-12-11'
      }
    });
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('omits maintenance fields for a general expense', () => {
    component.form.setValue({
      category: CreateExpenseRequestCategoryEnum.Insurance,
      title: 'Car insurance',
      expenseDate: '2026-12-11',
      amount: 1200,
      odometerKm: null,
      notes: '',
      workshopName: '',
      replacedParts: '',
      warrantyUntil: ''
    });

    fixture.nativeElement.querySelector('form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    expect(createExpense).toHaveBeenCalledWith('vehicle-1', {
      category: CreateExpenseRequestCategoryEnum.Insurance,
      title: 'Car insurance',
      expenseDate: '2026-12-11',
      amount: 1200,
      odometerKm: undefined,
      notes: undefined,
      maintenance: undefined
    });
  });
});
