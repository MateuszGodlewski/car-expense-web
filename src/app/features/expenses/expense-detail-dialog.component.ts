import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslocoPipe } from '@jsverse/transloco';

import { ExpenseResponse, ExpenseResponseCategoryEnum, FuelHistoryItem } from '../../core/api';

export type ExpenseDetailDialogData =
  | {
      type: 'expense';
      entry: ExpenseResponse;
      currency: string;
      fuelEntry?: FuelHistoryItem;
    }
  | {
      type: 'fuel';
      entry: FuelHistoryItem;
      currency: string;
      notes?: string;
    };

@Component({
  selector: 'app-expense-detail-dialog',
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatDialogModule, TranslocoPipe],
  templateUrl: './expense-detail-dialog.component.html',
  styleUrl: './expense-detail-dialog.component.scss',
})
export class ExpenseDetailDialogComponent {
  protected readonly data = inject<ExpenseDetailDialogData>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<ExpenseDetailDialogComponent, 'edit' | void>);
  protected readonly maintenance = computed(() =>
    this.data.type === 'expense' ? (this.data.entry.maintenance ?? null) : null,
  );
  protected readonly fuelDetails = computed<FuelHistoryItem | null>(() => {
    if (this.data.type === 'fuel') {
      return this.data.entry;
    }

    if (this.data.entry.category === ExpenseResponseCategoryEnum.Fuel) {
      return this.data.fuelEntry ?? {};
    }

    return null;
  });
}
