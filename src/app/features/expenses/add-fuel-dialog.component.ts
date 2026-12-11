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
import { finalize } from 'rxjs';

import { CreateFuelRequest, FuelControllerService } from '../../core/api';

export interface AddFuelDialogData {
  vehicleId: string;
  initialOdometerKm?: number;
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
    TranslocoPipe
  ],
  templateUrl: './add-fuel-dialog.component.html'
})
export class AddFuelDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddFuelDialogComponent>);
  private readonly data = inject<AddFuelDialogData>(MAT_DIALOG_DATA);
  private readonly fuelApi = inject(FuelControllerService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  readonly form = this.formBuilder.nonNullable.group({
    date: [new Date().toISOString().slice(0, 10), Validators.required],
    odometerKm: [
      this.data.initialOdometerKm ?? 0,
      [Validators.required, Validators.min(0)]
    ],
    liters: [null as number | null, [Validators.required, Validators.min(0.01)]],
    pricePerLiter: [null as number | null, [Validators.required, Validators.min(0.01)]],
    fullTank: [true, Validators.required],
    stationName: [''],
    notes: ['']
  });
  private readonly formValues = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue()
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

    const request: CreateFuelRequest = {
      date: values.date,
      amount: values.liters * values.pricePerLiter,
      odometerKm: values.odometerKm,
      title: this.transloco.translate('expenses.fuelEntryTitle'),
      notes: values.notes || undefined,
      liters: values.liters,
      pricePerLiter: values.pricePerLiter,
      fullTank: values.fullTank,
      stationName: values.stationName || undefined
    };

    this.submitting.set(true);
    this.fuelApi
      .create1(this.data.vehicleId, request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open(
            this.transloco.translate('expenses.fuelAdded'),
            this.transloco.translate('common.close'),
            { duration: 4000 }
          );
          this.dialogRef.close(true);
        },
        error: (error: unknown) => {
          console.error('Failed to add fuel entry.', error);
          this.snackBar.open(
            this.transloco.translate('expenses.fuelAddError'),
            this.transloco.translate('common.close'),
            { duration: 6000 }
          );
        }
      });
  }
}
