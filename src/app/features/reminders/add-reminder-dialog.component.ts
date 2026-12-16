import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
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
  ReminderControllerService,
  ReminderResponse,
  ReminderResponseTypeEnum,
  UpdateReminderRequest,
  UpdateReminderRequestTypeEnum,
} from '../../core/api';
import { apiErrorMessage, applyApiFieldErrors } from '../../core/api-error';

export interface AddReminderDialogData {
  vehicleId: string;
  reminder?: ReminderResponse;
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
    TranslocoPipe,
  ],
  templateUrl: './add-reminder-dialog.component.html',
})
export class AddReminderDialogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly dialogRef = inject(MatDialogRef<AddReminderDialogComponent>);
  private readonly data = inject<AddReminderDialogData>(MAT_DIALOG_DATA);
  private readonly reminderApi = inject(ReminderControllerService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  readonly submitting = signal(false);
  readonly isEditing = !!this.data.reminder?.id;
  readonly reminderTypes = Object.values(CreateReminderRequestTypeEnum);
  readonly form = this.formBuilder.nonNullable.group(
    {
      type: [this.toCreateType(this.data.reminder?.type), Validators.required],
      title: [this.data.reminder?.title ?? '', [Validators.required, Validators.maxLength(150)]],
      dueDate: [this.data.reminder?.dueDate?.slice(0, 10) ?? ''],
      dueOdometerKm: [this.data.reminder?.dueOdometerKm ?? null, Validators.min(0.01)],
      notes: [this.data.reminder?.notes ?? ''],
    },
    { validators: dueDateOrOdometerValidator },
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
      notes: values.notes || undefined,
    };
    const updateRequest: UpdateReminderRequest = {
      ...request,
      type: this.toUpdateType(values.type),
    };

    this.submitting.set(true);
    const operation =
      this.isEditing && this.data.reminder?.id
        ? this.reminderApi.update1(this.data.reminder.id, updateRequest)
        : this.reminderApi.create(this.data.vehicleId, request);

    operation.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.snackBar.open(
          this.transloco.translate(
            this.isEditing ? 'reminders.reminderUpdated' : 'reminders.reminderAdded',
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

  private toCreateType(type: ReminderResponseTypeEnum | undefined): CreateReminderRequestTypeEnum {
    switch (type) {
      case ReminderResponseTypeEnum.Insurance:
        return CreateReminderRequestTypeEnum.Insurance;
      case ReminderResponseTypeEnum.Inspection:
        return CreateReminderRequestTypeEnum.Inspection;
      case ReminderResponseTypeEnum.Service:
        return CreateReminderRequestTypeEnum.Service;
      default:
        return CreateReminderRequestTypeEnum.Other;
    }
  }

  private toUpdateType(type: CreateReminderRequestTypeEnum): UpdateReminderRequestTypeEnum {
    switch (type) {
      case CreateReminderRequestTypeEnum.Insurance:
        return UpdateReminderRequestTypeEnum.Insurance;
      case CreateReminderRequestTypeEnum.Inspection:
        return UpdateReminderRequestTypeEnum.Inspection;
      case CreateReminderRequestTypeEnum.Service:
        return UpdateReminderRequestTypeEnum.Service;
      default:
        return UpdateReminderRequestTypeEnum.Other;
    }
  }
}
