import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import {
  CreateExpenseRequest,
  CreateExpenseRequestCategoryEnum,
  ExpenseControllerService
} from '../../core/api';

export interface AddExpenseDialogData {
  vehicleId: string;
}

@Component({
  selector: 'app-add-expense-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    ReactiveFormsModule,
    TranslocoPipe
  ],
  templateUrl: './add-expense-dialog.component.html'
})
export class AddExpenseDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddExpenseDialogComponent>);
  private readonly data = inject<AddExpenseDialogData>(MAT_DIALOG_DATA);
  private readonly expenseApi = inject(ExpenseControllerService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  protected readonly categories = Object.values(CreateExpenseRequestCategoryEnum).filter(
    (category) => category !== CreateExpenseRequestCategoryEnum.Fuel
  );
  protected readonly maintenanceCategory = CreateExpenseRequestCategoryEnum.Maintenance;
  protected readonly form = this.formBuilder.nonNullable.group({
    category: [CreateExpenseRequestCategoryEnum.Other, Validators.required],
    title: ['', [Validators.required, Validators.maxLength(150)]],
    expenseDate: [new Date().toISOString().slice(0, 10), Validators.required],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    odometerKm: [null as number | null, Validators.min(0)],
    notes: [''],
    workshopName: [''],
    replacedParts: [''],
    warrantyUntil: ['']
  });

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.amount === null) {
      return;
    }

    const request: CreateExpenseRequest = {
      category: values.category,
      title: values.title,
      expenseDate: values.expenseDate,
      amount: values.amount,
      odometerKm: values.odometerKm ?? undefined,
      notes: values.notes || undefined,
      maintenance:
        values.category === CreateExpenseRequestCategoryEnum.Maintenance
          ? {
              workshopName: values.workshopName || undefined,
              replacedParts: values.replacedParts || undefined,
              warrantyUntil: values.warrantyUntil || undefined
            }
          : undefined
    };

    this.submitting.set(true);
    this.expenseApi
      .create2(this.data.vehicleId, request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open(
            this.transloco.translate('expenses.expenseAdded'),
            this.transloco.translate('common.close'),
            { duration: 4000 }
          );
          this.dialogRef.close(true);
        },
        error: (error: unknown) => {
          console.error('Failed to add expense.', error);
          this.snackBar.open(
            this.transloco.translate('expenses.expenseAddError'),
            this.transloco.translate('common.close'),
            { duration: 6000 }
          );
        }
      });
  }
}
