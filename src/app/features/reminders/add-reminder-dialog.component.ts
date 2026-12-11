import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import {
  CreateReminderRequest,
  CreateReminderRequestTypeEnum,
  ReminderControllerService
} from '../../core/api';

export interface AddReminderDialogData {
  vehicleId: string;
}

function dueDateOrOdometerValidator(control: AbstractControl): ValidationErrors | null {
  const dueDate = control.get('dueDate')?.value as string | null;
  const dueOdometerKm = control.get('dueOdometerKm')?.value as number | null;
  return dueDate || (dueOdometerKm !== null && dueOdometerKm > 0)
    ? null
    : { dueDateOrOdometerRequired: true };
}

@Component({
  selector: 'app-add-reminder-dialog',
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
  templateUrl: './add-reminder-dialog.component.html'
})
export class AddReminderDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddReminderDialogComponent>);
  private readonly data = inject<AddReminderDialogData>(MAT_DIALOG_DATA);
  private readonly reminderApi = inject(ReminderControllerService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  readonly submitting = signal(false);
  readonly reminderTypes = Object.values(CreateReminderRequestTypeEnum);
  readonly form = this.formBuilder.nonNullable.group(
    {
      type: [CreateReminderRequestTypeEnum.Other, Validators.required],
      title: ['', [Validators.required, Validators.maxLength(150)]],
      dueDate: [''],
      dueOdometerKm: [null as number | null, Validators.min(0.01)],
      notes: ['']
    },
    { validators: dueDateOrOdometerValidator }
  );

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const request: CreateReminderRequest = {
      type: values.type,
      title: values.title,
      dueDate: values.dueDate || undefined,
      dueOdometerKm: values.dueOdometerKm ?? undefined,
      notes: values.notes || undefined
    };

    this.submitting.set(true);
    this.reminderApi
      .create(this.data.vehicleId, request)
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => {
          this.snackBar.open(
            this.transloco.translate('reminders.reminderAdded'),
            this.transloco.translate('common.close'),
            { duration: 4000 }
          );
          this.dialogRef.close(true);
        },
        error: (error: unknown) => {
          console.error('Failed to add reminder.', error);
          this.snackBar.open(
            this.transloco.translate('reminders.reminderAddError'),
            this.transloco.translate('common.close'),
            { duration: 6000 }
          );
        }
      });
  }
}
