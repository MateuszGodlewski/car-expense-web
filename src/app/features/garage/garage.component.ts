import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { VehicleResponse, VehiclesService } from '../../core/api';
import { apiErrorMessage } from '../../core/api-error';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddVehicleDialogComponent, AddVehicleDialogData } from './add-vehicle-dialog.component';
import {
  ConfirmDeleteVehicleDialogComponent,
  ConfirmDeleteVehicleDialogData,
} from './confirm-delete-vehicle-dialog.component';

@Component({
  selector: 'app-garage',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatTooltipModule,
    TranslocoPipe,
  ],
  templateUrl: './garage.component.html',
  styleUrl: './garage.component.scss',
})
export class GarageComponent {
  protected readonly vehicleContext = inject(VehicleContextService);
  private readonly dialog = inject(MatDialog);
  private readonly vehiclesApi = inject(VehiclesService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);
  protected readonly deletingVehicleId = signal<string | null>(null);

  protected openAddVehicleDialog(): void {
    this.dialog.open(AddVehicleDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
    });
  }

  protected openEditVehicleDialog(vehicle: VehicleResponse): void {
    this.dialog.open<AddVehicleDialogComponent, AddVehicleDialogData>(AddVehicleDialogComponent, {
      width: '560px',
      maxWidth: '95vw',
      data: { vehicle },
    });
  }

  protected selectVehicle(vehicle: VehicleResponse): void {
    if (vehicle.id) {
      this.vehicleContext.selectVehicle(vehicle.id);
    }
  }

  protected isSelected(vehicle: VehicleResponse): boolean {
    return vehicle.id === this.vehicleContext.selectedVehicleId();
  }

  protected vehicleName(vehicle: VehicleResponse): string {
    return `${vehicle.make ?? ''} ${vehicle.model ?? ''}`.trim();
  }

  protected confirmDeleteVehicle(vehicle: VehicleResponse): void {
    const vehicleId = vehicle.id;
    if (!vehicleId) {
      return;
    }

    const data: ConfirmDeleteVehicleDialogData = {
      vehicleName: this.vehicleName(vehicle),
    };
    this.dialog
      .open(ConfirmDeleteVehicleDialogComponent, {
        width: '420px',
        maxWidth: '95vw',
        data,
      })
      .afterClosed()
      .subscribe((confirmed: boolean) => {
        if (confirmed) {
          this.deleteVehicle(vehicleId);
        }
      });
  }

  private deleteVehicle(id: string): void {
    this.deletingVehicleId.set(id);
    this.vehiclesApi
      .deleteVehicle(id)
      .pipe(finalize(() => this.deletingVehicleId.set(null)))
      .subscribe({
        next: () => {
          this.vehicleContext.loadVehicles();
          this.snackBar.open(
            this.transloco.translate('garage.vehicleDeleted'),
            this.transloco.translate('common.close'),
            { duration: 4000 },
          );
        },
        error: (error: unknown) => {
          this.snackBar.open(
            apiErrorMessage(error, this.transloco.translate('common.genericSaveError')),
            this.transloco.translate('common.close'),
            { duration: 6000 },
          );
        },
      });
  }
}
