import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable, finalize } from 'rxjs';

import {
  CreateFuelRequest,
  FuelService,
  FuelEntryControllerService,
  FuelHistoryItem,
  UpdateFuelEntryRequest,
} from '../../core/api';
import { apiErrorMessage, applyApiFieldErrors } from '../../core/api-error';
import { VehicleContextService } from '../../core/state/vehicle-context.service';

export interface AddFuelDialogData {
  vehicleId: string;
  initialOdometerKm?: number;
  entry?: FuelHistoryItem;
  notes?: string;
}

@Component({
  selector: 'app-add-fuel-dialog',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    ReactiveFormsModule,
    TranslocoPipe,
  ],
  templateUrl: './add-fuel-dialog.component.html',
})
export class AddFuelDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddFuelDialogComponent>);
  private readonly data = inject<AddFuelDialogData>(MAT_DIALOG_DATA);
  private readonly fuelApi = inject(FuelService);
  private readonly fuelEntryApi = inject(FuelEntryControllerService);
  protected readonly vehicleContext = inject(VehicleContextService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  protected readonly isEditing = !!this.data.entry;
  readonly form = this.formBuilder.nonNullable.group({
    date: [
      this.data.entry?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
      Validators.required,
    ],
    odometerKm: [
      this.data.entry?.odometerKm ?? this.data.initialOdometerKm ?? 0,
      [Validators.required, Validators.min(0)],
    ],
    liters: [this.data.entry?.liters ?? null, [Validators.required, Validators.min(0.01)]],
    pricePerLiter: [
      this.data.entry?.pricePerLiter ?? null,
      [Validators.required, Validators.min(0.01)],
    ],
    fullTank: [this.data.entry?.fullTank ?? true],
    stationName: [this.data.entry?.stationName ?? ''],
    notes: [this.data.notes ?? ''],
  });
  private readonly formValues = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly totalCost = computed(() => {
    const values = this.formValues();
    const liters = values.liters ?? 0;
    const pricePerLiter = values.pricePerLiter ?? 0;
    return liters * pricePerLiter;
  });

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.liters === null || values.pricePerLiter === null) {
      return;
    }

    if (this.isEditing && !this.data.entry?.expenseId) {
      this.snackBar.open(
        this.transloco.translate('expenses.fuelUpdateError'),
        this.transloco.translate('common.close'),
        { duration: 6000 },
      );
      return;
    }

    const request: CreateFuelRequest = {
      date: values.date,
      amount: values.liters * values.pricePerLiter,
      odometerKm: values.odometerKm,
      title: this.transloco.translate('expenses.fuelEntryTitle'),
      notes: values.notes || undefined,
      liters: values.liters,
      pricePerLiter: values.pricePerLiter,
      fullTank: values.fullTank,
      stationName: values.stationName || undefined,
    };
    const updateRequest: UpdateFuelEntryRequest = {
      expenseDate: values.date,
      odometerKm: values.odometerKm,
      liters: values.liters,
      pricePerLiter: values.pricePerLiter,
      isFullTank: values.fullTank,
      stationName: values.stationName || undefined,
      notes: values.notes || undefined,
    };

    this.submitting.set(true);
    const operation: Observable<unknown> =
      this.isEditing && this.data.entry?.expenseId
        ? this.fuelEntryApi.update2(this.data.entry.expenseId, updateRequest)
        : this.fuelApi.create1(this.data.vehicleId, request);

    operation.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.snackBar.open(
          this.transloco.translate(this.isEditing ? 'expenses.fuelUpdated' : 'expenses.fuelAdded'),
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
}
