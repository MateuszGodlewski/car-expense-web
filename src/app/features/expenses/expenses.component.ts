import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import {
  ExpenseControllerService,
  ExpenseCrudControllerService,
  ExpenseResponse,
  FuelService,
  FuelEntryControllerService,
  FuelHistoryItem,
  PageExpenseResponse,
} from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ApiError } from '../../core/api-error';
import { ConfirmDeleteDialogComponent } from '../../shared/confirm-delete-dialog.component';
import { AddExpenseDialogComponent } from './add-expense-dialog.component';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';
import {
  ExpenseDetailDialogComponent,
  ExpenseDetailDialogData,
} from './expense-detail-dialog.component';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-expenses',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatPaginatorModule,
    MatTableModule,
    MatTabsModule,
    MatTooltipModule,
    RouterLink,
    TranslocoPipe,
  ],
  templateUrl: './expenses.component.html',
  styleUrl: './expenses.component.scss',
})
export class ExpensesComponent {
  protected readonly vehicleContext = inject(VehicleContextService);
  private readonly expenseApi = inject(ExpenseControllerService);
  private readonly expenseCrudApi = inject(ExpenseCrudControllerService);
  private readonly fuelApi = inject(FuelService);
  private readonly fuelEntryApi = inject(FuelEntryControllerService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly expenses = signal<ExpenseResponse[]>([]);
  readonly fuelEntries = signal<FuelHistoryItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly expenseError = signal<ApiError | null>(null);
  protected readonly fuelLoading = signal(false);
  protected readonly fuelError = signal<ApiError | null>(null);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(PAGE_SIZE);
  protected readonly totalExpenses = signal(0);
  readonly selectedTabIndex = signal(0);
  protected readonly expenseColumns = [
    'date',
    'category',
    'title',
    'odometer',
    'amount',
    'actions',
  ];
  protected readonly fuelColumns = [
    'date',
    'station',
    'odometer',
    'liters',
    'pricePerLiter',
    'fullTank',
    'consumption',
    'amount',
    'actions',
  ];

  constructor() {
    effect(() => {
      const vehicleId = this.vehicleContext.selectedVehicleId();
      if (vehicleId) {
        this.loadData(vehicleId);
      } else {
        this.expenses.set([]);
        this.fuelEntries.set([]);
        this.totalExpenses.set(0);
        this.expenseError.set(null);
        this.fuelError.set(null);
      }
    });
  }

  protected openFuelDialog(entry?: FuelHistoryItem, notes?: string): void {
    const selectedVehicle = this.vehicleContext.selectedVehicle();
    if (!selectedVehicle?.id) {
      return;
    }

    this.dialog
      .open(AddFuelDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data: {
          vehicleId: selectedVehicle.id,
          initialOdometerKm: selectedVehicle.initialOdometerKm,
          entry,
          notes,
        },
      })
      .afterClosed()
      .subscribe((saved: boolean) => {
        if (saved) {
          this.reload();
        }
      });
  }

  protected openExpenseDialog(expense?: ExpenseResponse): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (!vehicleId) {
      return;
    }

    this.dialog
      .open(AddExpenseDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data: { vehicleId, expense },
      })
      .afterClosed()
      .subscribe((saved: boolean) => {
        if (saved) {
          this.reload();
        }
      });
  }

  protected onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.reload();
  }

  protected reload(): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (vehicleId) {
      this.loadData(vehicleId);
    }
  }

  protected openExpenseDetails(expense: ExpenseResponse, event?: Event): void {
    event?.stopPropagation();

    const data: ExpenseDetailDialogData = {
      type: 'expense',
      entry: expense,
      currency: this.vehicleContext.selectedVehicle()?.currency ?? 'PLN',
      fuelEntry:
        expense.category === 'FUEL' && expense.id
          ? this.fuelEntries().find((entry) => entry.expenseId === expense.id)
          : undefined,
    };
    this.openDetailsDialog(data);
  }

  protected openEditExpense(expense: ExpenseResponse, event?: Event): void {
    event?.stopPropagation();
    this.openExpenseDialog(expense);
  }

  openEditFuel(entry: FuelHistoryItem, event?: Event): void {
    event?.stopPropagation();
    this.openFuelDialog(
      entry,
      this.expenses().find((expense) => expense.id === entry.expenseId)?.notes,
    );
  }

  protected confirmDeleteExpense(expense: ExpenseResponse, event?: Event): void {
    event?.stopPropagation();
    const expenseId = expense.id;
    if (!expenseId) {
      return;
    }

    this.dialog
      .open(ConfirmDeleteDialogComponent, {
        width: '420px',
        maxWidth: '95vw',
        data: {
          itemName: expense.title || this.transloco.translate('expenses.titleColumn'),
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean) => {
        if (confirmed) {
          this.expenseCrudApi.delete3(expenseId).subscribe({
            next: () => {
              this.showMessage('expenses.expenseDeleted');
              this.reload();
            },
            error: (error: unknown) => {
              this.showApiError(error);
            },
          });
        }
      });
  }

  confirmDeleteFuel(entry: FuelHistoryItem, event?: Event): void {
    event?.stopPropagation();
    const expenseId = entry.expenseId;
    if (!expenseId) {
      return;
    }

    this.dialog
      .open(ConfirmDeleteDialogComponent, {
        width: '420px',
        maxWidth: '95vw',
        data: {
          itemName: entry.stationName || this.transloco.translate('expenses.fuelEntryTitle'),
        },
      })
      .afterClosed()
      .subscribe((confirmed: boolean) => {
        if (confirmed) {
          this.fuelEntryApi.delete2(expenseId).subscribe({
            next: () => {
              this.showMessage('expenses.fuelDeleted');
              this.reload();
            },
            error: (error: unknown) => {
              this.showApiError(error);
            },
          });
        }
      });
  }

  private openDetailsDialog(data: ExpenseDetailDialogData): void {
    this.dialog
      .open(ExpenseDetailDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data,
      })
      .afterClosed()
      .subscribe((action: 'edit' | void) => {
        if (action !== 'edit') {
          return;
        }

        if (data.type === 'fuel') {
          this.openFuelDialog(data.entry, data.notes);
        } else if (data.entry.category === 'FUEL' && data.fuelEntry) {
          this.openFuelDialog(data.fuelEntry, data.entry.notes);
        } else {
          this.openExpenseDialog(data.entry);
        }
      });
  }

  protected openFuelDetails(entry: FuelHistoryItem, event?: Event): void {
    event?.stopPropagation();

    const data: ExpenseDetailDialogData = {
      type: 'fuel',
      entry,
      currency: this.vehicleContext.selectedVehicle()?.currency ?? 'PLN',
      notes: this.expenses().find((expense) => expense.id === entry.expenseId)?.notes,
    };
    this.dialog.open(ExpenseDetailDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data,
    });
  }

  private loadData(vehicleId: string): void {
    this.loading.set(true);
    this.expenseError.set(null);
    this.expenseApi
      .list1(vehicleId, this.pageIndex(), this.pageSize())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response: PageExpenseResponse) => {
          this.expenses.set(response.content ?? []);
          this.totalExpenses.set(response.totalElements ?? response.content?.length ?? 0);
        },
        error: (error: ApiError) => {
          this.expenseError.set(error);
        },
      });

    this.fuelLoading.set(true);
    this.fuelError.set(null);
    this.fuelApi
      .history(vehicleId)
      .pipe(finalize(() => this.fuelLoading.set(false)))
      .subscribe({
        next: (entries) => this.fuelEntries.set(entries),
        error: (error: ApiError) => {
          this.fuelError.set(error);
        },
      });
  }

  private showMessage(key: string): void {
    this.snackBar.open(this.transloco.translate(key), this.transloco.translate('common.close'), {
      duration: 4000,
    });
  }

  private showApiError(error: unknown): void {
    this.snackBar.open(
      apiErrorMessage(error, this.transloco.translate('common.genericSaveError')),
      this.transloco.translate('common.close'),
      { duration: 6000 },
    );
  }
}
