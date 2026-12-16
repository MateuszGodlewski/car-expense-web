import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, throwError } from 'rxjs';

import {
  ExpenseControllerService,
  ExpenseCrudControllerService,
  FuelEntryControllerService,
  FuelService,
  VehicleResponse,
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ApiErrorException } from '../../core/api-error';
import { AddExpenseDialogComponent } from './add-expense-dialog.component';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';
import { ExpenseDetailDialogComponent } from './expense-detail-dialog.component';
import { ExpensesComponent } from './expenses.component';

describe('ExpensesComponent', () => {
  let fixture: ComponentFixture<ExpensesComponent>;
  let component: ExpensesComponent;
  let expenseApi: { list1: ReturnType<typeof vi.fn> };
  let expenseCrudApi: { delete3: ReturnType<typeof vi.fn> };
  let fuelApi: { history: ReturnType<typeof vi.fn> };
  let fuelEntryApi: { delete2: ReturnType<typeof vi.fn> };
  let dialog: { open: ReturnType<typeof vi.fn> };
  const selectedVehicleId = signal<string | null>('vehicle-1');
  const selectedVehicle = signal<VehicleResponse | null>({
    id: 'vehicle-1',
    make: 'Toyota',
    model: 'Corolla',
    currency: 'PLN',
    initialOdometerKm: 12000,
  });

  beforeEach(async () => {
    selectedVehicleId.set('vehicle-1');
    selectedVehicle.set({
      id: 'vehicle-1',
      make: 'Toyota',
      model: 'Corolla',
      currency: 'PLN',
      initialOdometerKm: 12000,
    });
    expenseApi = {
      list1: vi.fn(() =>
        of({
          content: [{ id: 'expense-1', title: 'Oil change', amount: 350 }],
          totalElements: 1,
        }),
      ),
    };
    expenseCrudApi = {
      delete3: vi.fn(() => of(undefined)),
    };
    fuelApi = {
      history: vi.fn(() =>
        of([
          {
            expenseId: 'fuel-1',
            liters: 40,
            pricePerLiter: 6.25,
            consumptionPer100Km: 6.5,
          },
        ]),
      ),
    };
    fuelEntryApi = {
      delete2: vi.fn(() => of(undefined)),
    };
    dialog = {
      open: vi.fn(() => ({
        afterClosed: () => of(true),
      })),
    };

    await TestBed.configureTestingModule({
      imports: [
        ExpensesComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              expenses: {
                addExpense: 'Add Expense',
                addFuelEntry: 'Add Fuel Entry',
                actions: 'Actions',
                amount: 'Amount',
                category: 'Category',
                consumption: 'Consumption',
                description: 'Track expenses.',
                expensesTab: 'Expenses',
                fuelTab: 'Fuel',
                loading: 'Loading...',
                noExpenses: 'No expenses',
                noFuelEntries: 'No fuel entries',
                odometer: 'Odometer',
                pricePerLiter: 'Price per liter',
                station: 'Station',
                totalCost: 'Total cost',
                title: 'Expenses & Fuel',
                viewDetails: 'View details',
              },
            },
          },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: VehicleContextService,
          useValue: {
            selectedVehicleId,
            selectedVehicle,
            vehicles: signal([]),
            loading: signal(false),
          },
        },
        {
          provide: ExpenseControllerService,
          useValue: expenseApi,
        },
        {
          provide: FuelService,
          useValue: fuelApi,
        },
        {
          provide: ExpenseCrudControllerService,
          useValue: expenseCrudApi,
        },
        {
          provide: FuelEntryControllerService,
          useValue: fuelEntryApi,
        },
        {
          provide: MatDialog,
          useValue: dialog,
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExpensesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads expenses and fuel entries for the selected vehicle', () => {
    expect(expenseApi.list1).toHaveBeenCalledWith('vehicle-1', 0, 10);
    expect(fuelApi.history).toHaveBeenCalledWith('vehicle-1');
  });

  it('reloads when the selected vehicle changes', () => {
    selectedVehicleId.set('vehicle-2');
    fixture.detectChanges();

    expect(expenseApi.list1).toHaveBeenCalledWith('vehicle-2', 0, 10);
    expect(fuelApi.history).toHaveBeenCalledWith('vehicle-2');
  });

  it('loads calculated fuel consumption from the typed API response', () => {
    component.selectedTabIndex.set(1);

    expect(component.fuelEntries()[0].consumptionPer100Km).toBe(6.5);
    expect(component.selectedTabIndex()).toBe(1);
  });

  it('keeps existing expenses on load failure and retries the request', () => {
    const apiError = new ApiErrorException({
      status: 503,
      message: 'Expenses are temporarily unavailable.',
      fieldErrors: [],
    });
    expenseApi.list1
      .mockReturnValueOnce(throwError(() => apiError))
      .mockReturnValueOnce(
        of({
          content: [{ id: 'expense-2', title: 'Insurance', amount: 1200 }],
          totalElements: 1,
        }),
      );

    (component as unknown as { reload(): void }).reload();
    fixture.detectChanges();

    const state = component as unknown as {
      expenses: () => Array<{ title: string }>;
      expenseError: () => ApiErrorException | null;
    };
    expect(state.expenses()[0].title).toBe('Oil change');
    expect(state.expenseError()).toBe(apiError);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Expenses are temporarily unavailable.',
    );

    const retryButton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.load-error button',
    );
    retryButton?.click();
    fixture.detectChanges();

    expect(expenseApi.list1).toHaveBeenCalledTimes(3);
    expect(state.expenseError()).toBeNull();
    expect(state.expenses()[0].title).toBe('Insurance');
  });

  it('reloads fuel entries after adding a fuel entry', () => {
    const element = fixture.nativeElement as HTMLElement;
    const addFuelButton = element.querySelector('button[mat-stroked-button]') as HTMLButtonElement;

    addFuelButton?.click();

    expect(dialog.open).toHaveBeenCalledOnce();
    expect(fuelApi.history).toHaveBeenCalledTimes(2);
  });

  it('reloads expenses after adding an expense', () => {
    const element = fixture.nativeElement as HTMLElement;
    const addExpenseButton = element.querySelector('button[mat-flat-button]') as HTMLButtonElement;

    addExpenseButton?.click();

    expect(dialog.open).toHaveBeenCalledOnce();
    expect(expenseApi.list1).toHaveBeenCalledTimes(2);
  });

  it('opens expense details when a row is clicked', () => {
    const element = fixture.nativeElement as HTMLElement;
    const expenseRow = element.querySelector<HTMLTableRowElement>('tr.mat-mdc-row');
    expenseRow?.click();

    expect(dialog.open).toHaveBeenCalledWith(
      ExpenseDetailDialogComponent,
      expect.objectContaining({
        data: expect.objectContaining({
          type: 'expense',
          entry: expect.objectContaining({ id: 'expense-1', title: 'Oil change' }),
          currency: 'PLN',
        }),
      }),
    );
  });

  it('edits an expense from its row without opening the details dialog', () => {
    const element = fixture.nativeElement as HTMLElement;
    const editButton = [
      ...element.querySelectorAll<HTMLButtonElement>('td.mat-column-actions button'),
    ].find((button) => button.querySelector('mat-icon')?.textContent?.trim() === 'edit');
    editButton?.click();

    expect(dialog.open).toHaveBeenCalledWith(
      AddExpenseDialogComponent,
      expect.objectContaining({
        data: expect.objectContaining({
          vehicleId: 'vehicle-1',
          expense: expect.objectContaining({ id: 'expense-1' }),
        }),
      }),
    );
    expect(dialog.open).toHaveBeenCalledOnce();
  });

  it('confirms expense deletion, reloads both tables, and stops row-click details', () => {
    const element = fixture.nativeElement as HTMLElement;
    const deleteButton = [
      ...element.querySelectorAll<HTMLButtonElement>('td.mat-column-actions button'),
    ].find((button) => button.querySelector('mat-icon')?.textContent?.trim() === 'delete');
    deleteButton?.click();

    expect(expenseCrudApi.delete3).toHaveBeenCalledWith('expense-1');
    expect(expenseApi.list1).toHaveBeenCalledTimes(2);
    expect(fuelApi.history).toHaveBeenCalledTimes(2);
    expect(dialog.open).toHaveBeenCalledOnce();
    expect(dialog.open).not.toHaveBeenCalledWith(ExpenseDetailDialogComponent, expect.anything());
  });

  it('edits and deletes fuel entries with the generated fuel-entry CRUD service', () => {
    const entry = component.fuelEntries()[0];
    component.openEditFuel(entry);

    expect(dialog.open).toHaveBeenCalledWith(
      AddFuelDialogComponent,
      expect.objectContaining({
        data: expect.objectContaining({
          vehicleId: 'vehicle-1',
          entry: expect.objectContaining({ expenseId: 'fuel-1' }),
        }),
      }),
    );

    component.confirmDeleteFuel(entry);

    expect(fuelEntryApi.delete2).toHaveBeenCalledWith('fuel-1');
    expect(expenseApi.list1).toHaveBeenCalledTimes(3);
    expect(fuelApi.history).toHaveBeenCalledTimes(3);
  });
});
