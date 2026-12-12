import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import {
  CreateReminderRequestTypeEnum,
  ReminderControllerService,
  ReminderResponse,
  ReminderResponseTypeEnum,
} from '../../core/api';
import { AddReminderDialogComponent } from './add-reminder-dialog.component';

describe('AddReminderDialogComponent', () => {
  let fixture: ComponentFixture<AddReminderDialogComponent>;
  let component: AddReminderDialogComponent;
  let dialogData: { vehicleId: string; reminder?: ReminderResponse };
  let updateReminder: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    dialogData = { vehicleId: 'vehicle-1' };
    updateReminder = vi.fn(() => of({ id: 'reminder-1' }));

    await TestBed.configureTestingModule({
      imports: [
        AddReminderDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              common: { cancel: 'Cancel', close: 'Close' },
              reminders: {
                addReminder: 'Add Reminder',
                dueDate: 'Due date',
                dueOdometer: 'Due odometer',
                dueRequirement: 'Provide a due date or odometer.',
                notes: 'Notes',
                saveReminder: 'Save Reminder',
                title: 'Title',
                type: 'Type',
                types: {
                  INSURANCE: 'Insurance',
                  INSPECTION: 'Inspection',
                  SERVICE: 'Service',
                  OTHER: 'Other',
                },
              },
              validation: {
                positive: 'Enter a positive value.',
                required: 'Required.',
              },
            },
          },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: dialogData,
        },
        {
          provide: MatDialogRef,
          useValue: { close: vi.fn() },
        },
        {
          provide: ReminderControllerService,
          useValue: {
            create: vi.fn(() => of({ id: 'reminder-1' })),
            update1: updateReminder,
          },
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddReminderDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires either a due date or due odometer', () => {
    component.form.controls.title.setValue('Annual insurance renewal');

    expect(component.form.hasError('dueDateOrOdometerRequired')).toBe(true);

    component.form.controls.dueDate.setValue('2027-01-15');
    expect(component.form.hasError('dueDateOrOdometerRequired')).toBe(false);

    component.form.controls.dueDate.setValue('');
    component.form.controls.dueOdometerKm.setValue(45000);
    expect(component.form.hasError('dueDateOrOdometerRequired')).toBe(false);
  });

  it('rejects a non-positive odometer', () => {
    component.form.controls.dueOdometerKm.setValue(0);

    expect(component.form.controls.dueOdometerKm.hasError('min')).toBe(true);
  });

  it('updates an existing reminder with its edited due information', () => {
    dialogData.reminder = {
      id: 'reminder-1',
      title: 'Insurance renewal',
      type: ReminderResponseTypeEnum.Insurance,
      dueDate: '2027-01-15',
      dueOdometerKm: 45000,
      notes: 'Compare providers',
    };
    const editFixture = TestBed.createComponent(AddReminderDialogComponent);
    const editComponent = editFixture.componentInstance;
    editFixture.detectChanges();
    editComponent.form.setValue({
      type: CreateReminderRequestTypeEnum.Insurance,
      title: 'Renew insurance',
      dueDate: '2027-02-15',
      dueOdometerKm: 46000,
      notes: 'Review offers',
    });

    editFixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(updateReminder).toHaveBeenCalledWith('reminder-1', {
      title: 'Renew insurance',
      type: 'INSURANCE',
      dueDate: '2027-02-15',
      dueOdometerKm: 46000,
      notes: 'Review offers',
    });
  });
});
