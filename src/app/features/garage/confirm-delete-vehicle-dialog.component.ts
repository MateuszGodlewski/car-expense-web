import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslocoPipe } from '@jsverse/transloco';

export interface ConfirmDeleteVehicleDialogData {
  vehicleName: string;
}

@Component({
  selector: 'app-confirm-delete-vehicle-dialog',
  imports: [MatButtonModule, MatDialogModule, TranslocoPipe],
  template: `
    <h2 mat-dialog-title>{{ 'garage.deleteVehicleTitle' | transloco }}</h2>
    <mat-dialog-content>
      {{ 'garage.deleteVehicleConfirmation' | transloco: { vehicleName: data.vehicleName } }}
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>
        {{ 'common.cancel' | transloco }}
      </button>
      <button mat-flat-button type="button" (click)="dialogRef.close(true)">
        {{ 'garage.deleteVehicle' | transloco }}
      </button>
    </mat-dialog-actions>
  `
})
export class ConfirmDeleteVehicleDialogComponent {
  protected readonly data = inject<ConfirmDeleteVehicleDialogData>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<ConfirmDeleteVehicleDialogComponent, boolean>);
}
