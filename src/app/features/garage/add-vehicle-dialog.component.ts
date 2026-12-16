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
  CreateVehicleRequest,
  CreateVehicleRequestFuelTypeEnum,
  UpdateVehicleRequest,
  UpdateVehicleRequestFuelTypeEnum,
  VehicleResponse,
  VehiclesService,
} from '../../core/api';
import { apiErrorMessage, applyApiFieldErrors } from '../../core/api-error';
import { VehicleContextService } from '../../core/state/vehicle-context.service';

export interface AddVehicleDialogData {
  vehicle?: VehicleResponse;
}

@Component({
  selector: 'app-add-vehicle-dialog',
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
  templateUrl: './add-vehicle-dialog.component.html',
})
export class AddVehicleDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddVehicleDialogComponent>);
  private readonly data = inject<AddVehicleDialogData | null>(MAT_DIALOG_DATA, {
    optional: true,
  });
  private readonly vehiclesApi = inject(VehiclesService);
  private readonly vehicleContext = inject(VehicleContextService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  protected readonly isEditing = !!this.data?.vehicle?.id;
  protected readonly fuelTypes = Object.values(CreateVehicleRequestFuelTypeEnum);
  protected readonly form = this.formBuilder.nonNullable.group({
    make: [this.data?.vehicle?.make ?? '', [Validators.required, Validators.maxLength(100)]],
    model: [this.data?.vehicle?.model ?? '', [Validators.required, Validators.maxLength(100)]],
    productionYear: [
      this.data?.vehicle?.productionYear ?? new Date().getFullYear(),
      [Validators.required, Validators.min(1900), Validators.max(2100)],
    ],
    licensePlate: [this.data?.vehicle?.licensePlate ?? '', Validators.maxLength(20)],
    fuelType: [this.toCreateFuelType(this.data?.vehicle?.fuelType), Validators.required],
    currency: [
      this.data?.vehicle?.currency ?? 'PLN',
      [Validators.required, Validators.pattern(/^[A-Z]{3}$/)],
    ],
    initialOdometerKm: [
      this.data?.vehicle?.initialOdometerKm ?? 0,
      [Validators.required, Validators.min(0)],
    ],
  });

  protected normalizeCurrency(): void {
    const currencyControl = this.form.controls.currency;
    const normalizedCurrency = currencyControl.value.toUpperCase();
    if (currencyControl.value !== normalizedCurrency) {
      currencyControl.setValue(normalizedCurrency, { emitEvent: false });
    }
  }

  protected submit(): void {
    this.normalizeCurrency();
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    this.submitting.set(true);

    const request: CreateVehicleRequest = values;
    const updateRequest: UpdateVehicleRequest = {
      ...values,
      fuelType: this.toUpdateFuelType(values.fuelType),
    };
    const operation =
      this.isEditing && this.data?.vehicle?.id
        ? this.vehiclesApi.updateVehicle(this.data.vehicle.id, updateRequest)
        : this.vehiclesApi.createVehicle(request);

    operation.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: (vehicle) => {
        if (this.isEditing) {
          this.vehicleContext.updateVehicleInState(vehicle);
        } else {
          this.vehicleContext.addVehicleToState(vehicle);
        }
        this.snackBar.open(
          this.transloco.translate(
            this.isEditing ? 'garage.vehicleUpdated' : 'garage.vehicleAdded',
          ),
          this.transloco.translate('common.close'),
          { duration: 4000 },
        );
        this.dialogRef.close(vehicle);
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

  private toCreateFuelType(
    fuelType: VehicleResponse['fuelType'],
  ): CreateVehicleRequestFuelTypeEnum {
    switch (fuelType) {
      case 'DIESEL':
        return CreateVehicleRequestFuelTypeEnum.Diesel;
      case 'LPG':
        return CreateVehicleRequestFuelTypeEnum.Lpg;
      case 'CNG':
        return CreateVehicleRequestFuelTypeEnum.Cng;
      case 'HYBRID':
        return CreateVehicleRequestFuelTypeEnum.Hybrid;
      case 'ELECTRIC':
        return CreateVehicleRequestFuelTypeEnum.Electric;
      default:
        return CreateVehicleRequestFuelTypeEnum.Petrol;
    }
  }

  private toUpdateFuelType(
    fuelType: CreateVehicleRequestFuelTypeEnum,
  ): UpdateVehicleRequestFuelTypeEnum {
    switch (fuelType) {
      case CreateVehicleRequestFuelTypeEnum.Diesel:
        return UpdateVehicleRequestFuelTypeEnum.Diesel;
      case CreateVehicleRequestFuelTypeEnum.Lpg:
        return UpdateVehicleRequestFuelTypeEnum.Lpg;
      case CreateVehicleRequestFuelTypeEnum.Cng:
        return UpdateVehicleRequestFuelTypeEnum.Cng;
      case CreateVehicleRequestFuelTypeEnum.Hybrid:
        return UpdateVehicleRequestFuelTypeEnum.Hybrid;
      case CreateVehicleRequestFuelTypeEnum.Electric:
        return UpdateVehicleRequestFuelTypeEnum.Electric;
      default:
        return UpdateVehicleRequestFuelTypeEnum.Petrol;
    }
  }
}
