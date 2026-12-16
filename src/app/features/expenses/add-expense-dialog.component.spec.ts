import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Observable, of, Subject } from 'rxjs';

import {
  CreateExpenseRequest,
  CreateExpenseRequestCategoryEnum,
  ExpenseControllerService,
  ExpenseCrudControllerService,
  ExpenseResponse,
  ExpenseResponseCategoryEnum,
} from '../../core/api';
import { AddExpenseDialogComponent } from './add-expense-dialog.component';
import { ApiErrorException } from '../../core/api-error';

describe('AddExpenseDialogComponent', () => {
  let fixture: ComponentFixture<AddExpenseDialogComponent>;
  let component: AddExpenseDialogComponent;
  let createExpense: ReturnType<
    typeof vi.fn<(vehicleId: string, request: CreateExpenseRequest) => Observable<ExpenseResponse>>
  >;
  let dialogRef: { close: ReturnType<typeof vi.fn> };
  let dialogData: { vehicleId: string; expense?: ExpenseResponse };
  let updateExpense: ReturnType<typeof vi.fn>;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    createExpense = vi.fn(() => of({ id: 'expense-1' }));
    dialogRef = { close: vi.fn() };
    dialogData = { vehicleId: 'vehicle-1' };
    updateExpense = vi.fn(() => of({ id: 'expense-1' }));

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
                  OTHER: 'Other',
                },
                date: 'Date',
                notes: 'Notes',
                odometer: 'Odometer',
                replacedParts: 'Replaced parts',
                saveExpense: 'Save Expense',
                title: 'Title',
                titlePlaceholder: 'e.g. Oil and filter change',
                warrantyUntil: 'Warranty until',
                workshop: 'Workshop',
              },
              validation: {
                positive: 'Enter a positive value.',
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
          useValue: dialogData,
        },
        {
          provide: MatDialogRef,
          useValue: dialogRef,
        },
        {
          provide: ExpenseControllerService,
          useValue: { create2: createExpense },
        },
        {
          provide: ExpenseCrudControllerService,
          useValue: { update3: updateExpense },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddExpenseDialogComponent);
    snackBarOpen = vi.spyOn(fixture.debugElement.injector.get(MatSnackBar), 'open');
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
      warrantyUntil: '2027-12-11',
    });

    expect(component.form.valid).toBe(true);
    (component as unknown as { submit(): void }).submit();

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
        warrantyUntil: '2027-12-11',
      },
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
      warrantyUntil: '',
    });

    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(createExpense).toHaveBeenCalledWith('vehicle-1', {
      category: CreateExpenseRequestCategoryEnum.Insurance,
      title: 'Car insurance',
      expenseDate: '2026-12-11',
      amount: 1200,
      odometerKm: undefined,
      notes: undefined,
      maintenance: undefined,
    });
  });

  it('uses an expense-specific title placeholder and validates negative odometer values', () => {
    const element = fixture.nativeElement as HTMLElement;
    const titleInput = element.querySelector<HTMLInputElement>('[formcontrolname="title"]');
    expect(titleInput?.placeholder).toBe('en.expenses.titlePlaceholder');

    component.form.controls.odometerKm.setValue(-1);
    component.form.controls.odometerKm.markAsTouched();
    fixture.detectChanges();

    expect(element.textContent).toContain('en.validation.nonNegative');
  });

  it('updates an existing expense with its edited maintenance fields', () => {
    dialogData.expense = {
      id: 'expense-1',
      category: ExpenseResponseCategoryEnum.Maintenance,
      title: 'Oil change',
      expenseDate: '2026-12-11',
      amount: 450,
      odometerKm: 12500,
    };
    const editFixture = TestBed.createComponent(AddExpenseDialogComponent);
    const editComponent = editFixture.componentInstance;
    editFixture.detectChanges();
    editComponent.form.setValue({
      category: CreateExpenseRequestCategoryEnum.Maintenance,
      title: 'Oil and filter change',
      expenseDate: '2026-12-11',
      amount: 475,
      odometerKm: 12600,
      notes: 'Annual service',
      workshopName: 'Local Garage',
      replacedParts: 'Oil filter',
      warrantyUntil: '2027-12-11',
    });

    editFixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(updateExpense).toHaveBeenCalledWith(
      'expense-1',
      expect.objectContaining({
        title: 'Oil and filter change',
        amount: 475,
        maintenance: {
          workshopName: 'Local Garage',
          replacedParts: 'Oil filter',
          warrantyUntil: '2027-12-11',
        },
      }),
    );
    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('shows the server message and applies matching field errors', () => {
    const failure = new Subject<ExpenseResponse>();
    createExpense.mockReturnValueOnce(failure);
    component.form.setValue({
      category: CreateExpenseRequestCategoryEnum.Other,
      title: 'Parking',
      expenseDate: '2026-12-11',
      amount: 20,
      odometerKm: null,
      notes: '',
      workshopName: '',
      replacedParts: '',
      warrantyUntil: '',
    });

    expect(component.form.valid).toBe(true);
    (component as unknown as { submit(): void }).submit();

    expect(createExpense).toHaveBeenCalledOnce();
    failure.error(
      new ApiErrorException({
        status: 400,
        code: 'VALIDATION_FAILED',
        message: 'Expense data is invalid.',
        fieldErrors: [
          { field: 'amount', message: 'Amount must be positive.' },
          { field: 'unknownField', message: 'Ignored.' },
        ],
      }),
    );
    expect(snackBarOpen).toHaveBeenCalledWith(
      'Expense data is invalid.',
      'en.common.close',
      expect.objectContaining({ duration: 6000 }),
    );
    expect(component.form.controls.amount.errors?.['server']).toBe('Amount must be positive.');
    expect(component.form.controls.amount.touched).toBe(true);
    expect(dialogRef.close).not.toHaveBeenCalled();
  });
});
