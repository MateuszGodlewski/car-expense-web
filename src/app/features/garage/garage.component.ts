import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslocoPipe } from '@jsverse/transloco';

import { VehicleResponse } from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddVehicleDialogComponent } from './add-vehicle-dialog.component';

@Component({
  selector: 'app-garage',
  imports: [
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    TranslocoPipe
  ],
  templateUrl: './garage.component.html',
  styleUrl: './garage.component.scss'
})
export class GarageComponent {
  protected readonly vehicleContext = inject(VehicleContextService);
  private readonly dialog = inject(MatDialog);

  protected openAddVehicleDialog(): void {
    this.dialog.open(AddVehicleDialogComponent, {
      width: '560px',
      maxWidth: '95vw'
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
}
