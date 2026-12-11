import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import {
  ExpenseControllerService,
  FuelControllerService,
  VehicleResponse
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ExpensesComponent } from './expenses.component';

describe('ExpensesComponent', () => {
  let fixture: ComponentFixture<ExpensesComponent>;
  let expenseApi: { list1: ReturnType<typeof vi.fn> };
  let fuelApi: { history: ReturnType<typeof vi.fn> };
  const selectedVehicleId = signal<string | null>('vehicle-1');
  const selectedVehicle = signal<VehicleResponse | null>({
    id: 'vehicle-1',
    make: 'Toyota',
    model: 'Corolla',
    currency: 'PLN',
    initialOdometerKm: 12000
  });

  beforeEach(async () => {
    expenseApi = {
      list1: vi.fn(() =>
        of({
          content: [{ id: 'expense-1', title: 'Oil change', amount: 350 }],
          totalElements: 1
        })
      )
    };
    fuelApi = {
      history: vi.fn(() =>
        of([{ expenseId: 'fuel-1', liters: 40, pricePerLiter: 6.25 }])
      )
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
                amount: 'Amount',
                category: 'Category',
                description: 'Track expenses.',
                expensesTab: 'Expenses',
                fuelTab: 'Fuel',
                loading: 'Loading...',
                noExpenses: 'No expenses',
                noFuelEntries: 'No fuel entries',
                odometer: 'Odometer',
                title: 'Expenses & Fuel'
              }
            }
          },
          translocoConfig: { defaultLang: 'en' }
        })
      ],
      providers: [
        {
          provide: VehicleContextService,
          useValue: {
            selectedVehicleId,
            selectedVehicle,
            vehicles: signal([]),
            loading: signal(false)
          }
        },
        {
          provide: ExpenseControllerService,
          useValue: expenseApi
        },
        {
          provide: FuelControllerService,
          useValue: fuelApi
        },
        {
          provide: MatDialog,
          useValue: { open: vi.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ExpensesComponent);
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
});
