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
  ExpenseControllerService,
  ExpenseResponse,
  ExpenseResponseCategoryEnum,
  ExpenseCrudControllerService,
  UpdateExpenseRequest,
  UpdateExpenseRequestCategoryEnum,
} from '../../core/api';
import { apiErrorMessage, applyApiFieldErrors } from '../../core/api-error';

export interface AddExpenseDialogData {
  vehicleId: string;
  expense?: ExpenseResponse;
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
    TranslocoPipe,
  ],
  templateUrl: './add-expense-dialog.component.html',
})
export class AddExpenseDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddExpenseDialogComponent>);
  private readonly data = inject<AddExpenseDialogData>(MAT_DIALOG_DATA);
  private readonly expenseApi = inject(ExpenseControllerService);
  private readonly expenseCrudApi = inject(ExpenseCrudControllerService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  protected readonly isEditing = !!this.data.expense?.id;
  protected readonly categories = Object.values(CreateExpenseRequestCategoryEnum).filter(
    (category) =>
      category !== CreateExpenseRequestCategoryEnum.Fuel ||
      this.data.expense?.category === ExpenseResponseCategoryEnum.Fuel,
  );
  protected readonly maintenanceCategory = CreateExpenseRequestCategoryEnum.Maintenance;
  readonly form = this.formBuilder.nonNullable.group({
    category: [this.toCreateCategory(this.data.expense?.category), Validators.required],
    title: [this.data.expense?.title ?? '', [Validators.required, Validators.maxLength(150)]],
    expenseDate: [
      this.data.expense?.expenseDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      Validators.required,
    ],
    amount: [this.data.expense?.amount ?? null, [Validators.required, Validators.min(0.01)]],
    odometerKm: [this.data.expense?.odometerKm ?? null, Validators.min(0)],
    notes: [this.data.expense?.notes ?? ''],
    workshopName: [this.data.expense?.maintenance?.workshopName ?? ''],
    replacedParts: [this.data.expense?.maintenance?.replacedParts ?? ''],
    warrantyUntil: [this.data.expense?.maintenance?.warrantyUntil ?? ''],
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

    const maintenance =
      values.category === CreateExpenseRequestCategoryEnum.Maintenance
        ? {
            workshopName: values.workshopName || undefined,
            replacedParts: values.replacedParts || undefined,
            warrantyUntil: values.warrantyUntil || undefined,
          }
        : undefined;
    const request: CreateExpenseRequest = {
      category: values.category,
      title: values.title,
      expenseDate: values.expenseDate,
      amount: values.amount,
      odometerKm: values.odometerKm ?? undefined,
      notes: values.notes || undefined,
      maintenance,
    };
    const updateRequest: UpdateExpenseRequest = {
      ...request,
      category: this.toUpdateCategory(values.category),
    };

    this.submitting.set(true);
    const operation =
      this.isEditing && this.data.expense?.id
        ? this.expenseCrudApi.update3(this.data.expense.id, updateRequest)
        : this.expenseApi.create2(this.data.vehicleId, request);

    operation.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.snackBar.open(
          this.transloco.translate(
            this.isEditing ? 'expenses.expenseUpdated' : 'expenses.expenseAdded',
          ),
          this.transloco.translate('common.close'),
          { duration: 4000 },
        );
        this.dialogRef.close(true);
      },
      error: (error: unknown) => {
        applyApiFieldErrors(this.form, error);
        this.snackBar.open(
          apiErrorMessage(
            error,
            this.transloco.translate('common.genericSaveError'),
          ),
          this.transloco.translate('common.close'),
          { duration: 6000 },
        );
      },
    });
  }

  private toCreateCategory(
    category: ExpenseResponseCategoryEnum | undefined,
  ): CreateExpenseRequestCategoryEnum {
    switch (category) {
      case ExpenseResponseCategoryEnum.Fuel:
        return CreateExpenseRequestCategoryEnum.Fuel;
      case ExpenseResponseCategoryEnum.Maintenance:
        return CreateExpenseRequestCategoryEnum.Maintenance;
      case ExpenseResponseCategoryEnum.Insurance:
        return CreateExpenseRequestCategoryEnum.Insurance;
      case ExpenseResponseCategoryEnum.Tax:
        return CreateExpenseRequestCategoryEnum.Tax;
      case ExpenseResponseCategoryEnum.Inspection:
        return CreateExpenseRequestCategoryEnum.Inspection;
      default:
        return CreateExpenseRequestCategoryEnum.Other;
    }
  }

  private toUpdateCategory(
    category: CreateExpenseRequestCategoryEnum,
  ): UpdateExpenseRequestCategoryEnum {
    switch (category) {
      case CreateExpenseRequestCategoryEnum.Fuel:
        return UpdateExpenseRequestCategoryEnum.Fuel;
      case CreateExpenseRequestCategoryEnum.Maintenance:
        return UpdateExpenseRequestCategoryEnum.Maintenance;
      case CreateExpenseRequestCategoryEnum.Insurance:
        return UpdateExpenseRequestCategoryEnum.Insurance;
      case CreateExpenseRequestCategoryEnum.Tax:
        return UpdateExpenseRequestCategoryEnum.Tax;
      case CreateExpenseRequestCategoryEnum.Inspection:
        return UpdateExpenseRequestCategoryEnum.Inspection;
      default:
        return UpdateExpenseRequestCategoryEnum.Other;
    }
  }
}
