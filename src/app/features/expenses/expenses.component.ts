import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import {
  ExpenseControllerService,
  ExpenseResponse,
  FuelControllerService,
  FuelHistoryItem,
  PageExpenseResponse
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddExpenseDialogComponent } from './add-expense-dialog.component';
import { AddFuelDialogComponent } from './add-fuel-dialog.component';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-expenses',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatChipsModule,
    MatDialogModule,
    MatIconModule,
    MatPaginatorModule,
    MatTableModule,
    MatTabsModule,
    RouterLink,
    TranslocoPipe
  ],
  templateUrl: './expenses.component.html',
  styleUrl: './expenses.component.scss'
})
export class ExpensesComponent {
  protected readonly vehicleContext = inject(VehicleContextService);
  private readonly expenseApi = inject(ExpenseControllerService);
  private readonly fuelApi = inject(FuelControllerService);
  private readonly dialog = inject(MatDialog);

  protected readonly expenses = signal<ExpenseResponse[]>([]);
  protected readonly fuelEntries = signal<FuelHistoryItem[]>([]);
  protected readonly loading = signal(false);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(PAGE_SIZE);
  protected readonly totalExpenses = signal(0);
  protected readonly expenseColumns = ['date', 'category', 'title', 'odometer', 'amount'];
  protected readonly fuelColumns = [
    'date',
    'station',
    'odometer',
    'liters',
    'pricePerLiter',
    'fullTank',
    'consumption',
    'amount'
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
      }
    });
  }

  protected openFuelDialog(): void {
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
          initialOdometerKm: selectedVehicle.initialOdometerKm
        }
      })
      .afterClosed()
      .subscribe((saved: boolean) => {
        if (saved) {
          this.reload();
        }
      });
  }

  protected openExpenseDialog(): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (!vehicleId) {
      return;
    }

    this.dialog
      .open(AddExpenseDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data: { vehicleId }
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

  private loadData(vehicleId: string): void {
    this.loading.set(true);
    this.expenseApi
      .list1(vehicleId, this.pageIndex(), this.pageSize())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response: PageExpenseResponse) => {
          this.expenses.set(response.content ?? []);
          this.totalExpenses.set(response.totalElements ?? response.content?.length ?? 0);
        },
        error: (error: unknown) => {
          console.error('Failed to load expenses.', error);
          this.expenses.set([]);
          this.totalExpenses.set(0);
        }
      });

    this.fuelApi.history(vehicleId).subscribe({
      next: (entries) => this.fuelEntries.set(entries),
      error: (error: unknown) => {
        console.error('Failed to load fuel entries.', error);
        this.fuelEntries.set([]);
      }
    });
  }
}
