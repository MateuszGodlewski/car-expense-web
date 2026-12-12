import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import {
  ReminderControllerService,
  ReminderResponse,
  ReminderResponseTypeEnum,
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ConfirmDeleteDialogComponent } from '../../shared/confirm-delete-dialog.component';
import { AddReminderDialogComponent } from './add-reminder-dialog.component';
import { RemindersComponent } from './reminders.component';

describe('RemindersComponent', () => {
  let fixture: ComponentFixture<RemindersComponent>;
  let dialog: { open: ReturnType<typeof vi.fn> };
  let reminderApi: {
    list: ReturnType<typeof vi.fn>;
    complete: ReturnType<typeof vi.fn>;
    delete1: ReturnType<typeof vi.fn>;
  };
  const reminder: ReminderResponse = {
    id: 'reminder-1',
    vehicleId: 'vehicle-1',
    title: 'Insurance renewal',
    type: ReminderResponseTypeEnum.Insurance,
    dueDate: '2027-01-15',
    completed: false,
  };

  beforeEach(async () => {
    dialog = {
      open: vi.fn(() => ({ afterClosed: () => of(true) })),
    };
    reminderApi = {
      list: vi.fn(() => of([reminder])),
      complete: vi.fn(() => of(undefined)),
      delete1: vi.fn(() => of(undefined)),
    };

    await TestBed.configureTestingModule({
      imports: [RemindersComponent, TranslocoTestingModule.forRoot({ langs: { en: {} } })],
      providers: [
        {
          provide: VehicleContextService,
          useValue: {
            selectedVehicleId: signal<string | null>('vehicle-1'),
            selectedVehicle: signal({ id: 'vehicle-1', make: 'Toyota', model: 'Corolla' }),
            vehicles: signal([]),
            loading: signal(false),
          },
        },
        { provide: ReminderControllerService, useValue: reminderApi },
        { provide: MatDialog, useValue: dialog },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RemindersComponent);
    fixture.detectChanges();
  });

  it('confirms reminder deletion and refreshes the list', () => {
    fixture.componentInstance.deleteReminder(reminder);

    expect(dialog.open).toHaveBeenCalledWith(
      ConfirmDeleteDialogComponent,
      expect.objectContaining({ data: { itemName: 'Insurance renewal' } }),
    );
    expect(reminderApi.delete1).toHaveBeenCalledWith('reminder-1');
    expect(reminderApi.list).toHaveBeenCalledTimes(2);
  });

  it('opens the reminder editor and reloads after a successful update', () => {
    fixture.componentInstance.editReminder(reminder);

    expect(dialog.open).toHaveBeenCalledWith(
      AddReminderDialogComponent,
      expect.objectContaining({
        data: { vehicleId: 'vehicle-1', reminder },
      }),
    );
    expect(reminderApi.list).toHaveBeenCalledTimes(2);
  });
});
