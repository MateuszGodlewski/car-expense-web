import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import {
  CreateVehicleRequest,
  CreateVehicleRequestFuelTypeEnum,
  VehiclesService
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';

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
    TranslocoPipe
  ],
  templateUrl: './add-vehicle-dialog.component.html'
})
export class AddVehicleDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddVehicleDialogComponent>);
  private readonly vehiclesApi = inject(VehiclesService);
  private readonly vehicleContext = inject(VehicleContextService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  protected readonly submitting = signal(false);
  protected readonly fuelTypes = Object.values(CreateVehicleRequestFuelTypeEnum);
  protected readonly form = this.formBuilder.nonNullable.group({
    make: ['', [Validators.required, Validators.maxLength(100)]],
    model: ['', [Validators.required, Validators.maxLength(100)]],
    productionYear: [
      new Date().getFullYear(),
      [Validators.required, Validators.min(1900), Validators.max(2100)]
    ],
    licensePlate: ['', Validators.maxLength(20)],
    fuelType: [CreateVehicleRequestFuelTypeEnum.Petrol, Validators.required],
    currency: ['PLN', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    initialOdometerKm: [0, [Validators.required, Validators.min(0)]]
  });

  protected submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const request: CreateVehicleRequest = this.form.getRawValue();
    this.submitting.set(true);

    this.vehiclesApi
      .createVehicle(request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (vehicle) => {
          this.vehicleContext.addVehicleToState(vehicle);
          this.snackBar.open(
            this.transloco.translate('garage.vehicleAdded'),
            this.transloco.translate('common.close'),
            { duration: 4000 }
          );
          this.dialogRef.close(vehicle);
        },
        error: (error: unknown) => {
          console.error('Failed to add vehicle.', error);
          this.snackBar.open(
            this.transloco.translate('garage.vehicleAddError'),
            this.transloco.translate('common.close'),
            { duration: 6000 }
          );
        }
      });
  }
}
