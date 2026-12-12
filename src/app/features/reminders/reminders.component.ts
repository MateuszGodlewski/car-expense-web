import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import {
  ReminderControllerService,
  ReminderResponse,
  ReminderResponseStatusEnum,
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddReminderDialogComponent } from './add-reminder-dialog.component';
import { ConfirmDeleteDialogComponent } from '../../shared/confirm-delete-dialog.component';

@Component({
  selector: 'app-reminders',
  imports: [
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatIconModule,
    MatSnackBarModule,
    RouterLink,
    TranslocoPipe,
  ],
  templateUrl: './reminders.component.html',
  styleUrl: './reminders.component.scss',
})
export class RemindersComponent {
  private readonly reminderApi = inject(ReminderControllerService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);
  protected readonly vehicleContext = inject(VehicleContextService);

  readonly reminders = signal<ReminderResponse[]>([]);
  readonly loading = signal(false);

  constructor() {
    effect(() => {
      const vehicleId = this.vehicleContext.selectedVehicleId();
      if (vehicleId) {
        this.loadReminders(vehicleId);
      } else {
        this.reminders.set([]);
      }
    });
  }

  openAddReminderDialog(): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (!vehicleId) {
      return;
    }

    this.dialog
      .open(AddReminderDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data: { vehicleId },
      })
      .afterClosed()
      .subscribe((saved: boolean) => {
        if (saved) {
          this.loadReminders(vehicleId);
        }
      });
  }

  markComplete(reminder: ReminderResponse): void {
    if (!reminder.id) {
      return;
    }

    this.reminderApi.complete(reminder.id).subscribe({
      next: () => {
        this.showMessage('reminders.markedComplete');
        this.reload();
      },
      error: (error: unknown) => {
        console.error('Failed to complete reminder.', error);
        this.showMessage('reminders.completeError');
      },
    });
  }

  deleteReminder(reminder: ReminderResponse): void {
    if (!reminder.id) {
      return;
    }

    const reminderId = reminder.id;
    this.dialog
      .open(ConfirmDeleteDialogComponent, {
        width: '420px',
        maxWidth: '95vw',
        data: { itemName: reminder.title ?? this.transloco.translate('reminders.title') },
      })
      .afterClosed()
      .subscribe((confirmed: boolean) => {
        if (confirmed) {
          this.reminderApi.delete1(reminderId).subscribe({
            next: () => {
              this.showMessage('reminders.deleted');
              this.reload();
            },
            error: (error: unknown) => {
              console.error('Failed to delete reminder.', error);
              this.showMessage('reminders.deleteError');
            },
          });
        }
      });
  }

  editReminder(reminder: ReminderResponse): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (!vehicleId || !reminder.id) {
      return;
    }

    this.dialog
      .open(AddReminderDialogComponent, {
        width: '560px',
        maxWidth: '95vw',
        data: { vehicleId, reminder },
      })
      .afterClosed()
      .subscribe((saved: boolean) => {
        if (saved) {
          this.loadReminders(vehicleId);
        }
      });
  }

  statusClass(reminder: ReminderResponse): string {
    if (reminder.status === ReminderResponseStatusEnum.Completed) {
      return 'completed';
    }
    if (reminder.status === ReminderResponseStatusEnum.Overdue) {
      return 'overdue';
    }
    return 'upcoming';
  }

  private loadReminders(vehicleId: string): void {
    this.loading.set(true);
    this.reminderApi.list(vehicleId).subscribe({
      next: (reminders) => {
        this.reminders.set(reminders);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        console.error('Failed to load reminders.', error);
        this.reminders.set([]);
        this.loading.set(false);
      },
    });
  }

  private reload(): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (vehicleId) {
      this.loadReminders(vehicleId);
    }
  }

  private showMessage(key: string): void {
    this.snackBar.open(this.transloco.translate(key), this.transloco.translate('common.close'), {
      duration: 4000,
    });
  }
}
