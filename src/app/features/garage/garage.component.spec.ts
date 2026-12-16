import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';

import { VehicleResponse, VehicleResponseFuelTypeEnum, VehiclesService } from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { AddVehicleDialogComponent } from './add-vehicle-dialog.component';
import { GarageComponent } from './garage.component';

describe('GarageComponent', () => {
  let fixture: ComponentFixture<GarageComponent>;
  let dialog: { open: ReturnType<typeof vi.fn> };
  let loadVehicles: ReturnType<typeof vi.fn>;
  let deleteVehicle: ReturnType<typeof vi.fn>;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  const vehicles = signal<VehicleResponse[]>([
    {
      id: 'vehicle-1',
      make: 'Toyota',
      model: 'Corolla',
      productionYear: 2020,
      licensePlate: 'ABC 123',
      fuelType: VehicleResponseFuelTypeEnum.Petrol,
      initialOdometerKm: 12000,
    },
  ]);
  const selectedVehicleId = signal<string | null>('vehicle-1');

  beforeEach(async () => {
    dialog = {
      open: vi.fn(() => ({ afterClosed: () => of(true) })),
    };
    loadVehicles = vi.fn();
    deleteVehicle = vi.fn(() => of(undefined));
    snackBarOpen = vi.fn();

    await TestBed.configureTestingModule({
      imports: [
        GarageComponent,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {
              garage: {
                active: 'Active',
                addVehicle: 'Add Vehicle',
                description: 'Manage your vehicles.',
                emptyDescription: 'Add your first vehicle.',
                emptyTitle: 'Your garage is empty',
                fuelType: 'Fuel type',
                fuelTypes: { PETROL: 'Petrol' },
                initialOdometer: 'Initial odometer',
                deleteVehicle: 'Delete',
                vehicleDeleted: 'Vehicle deleted.',
                vehicleDeleteError: 'Could not delete vehicle.',
                licensePlate: 'License plate',
                loading: 'Loading vehicles...',
                notSet: 'Not set',
                select: 'Select',
                title: 'Garage',
              },
            },
          },
          translocoConfig: {
            defaultLang: 'en',
          },
        }),
      ],
      providers: [
        {
          provide: VehicleContextService,
          useValue: {
            vehicles,
            selectedVehicleId,
            loading: signal(false),
            error: signal(null),
            selectVehicle: vi.fn(),
            loadVehicles,
          },
        },
        {
          provide: MatDialog,
          useValue: dialog,
        },
        {
          provide: VehiclesService,
          useValue: { deleteVehicle },
        },
        {
          provide: MatSnackBar,
          useValue: { open: snackBarOpen },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GarageComponent);
    fixture.detectChanges();
  });

  it('renders the vehicle card and active badge', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Toyota Corolla');
    expect(element.textContent).toContain('ABC 123');
    expect(element.textContent).toContain('en.garage.active');
  });

  it('opens the add vehicle dialog', () => {
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[mat-flat-button]',
    );

    button?.click();

    expect(dialog.open).toHaveBeenCalledOnce();
  });

  it('confirms vehicle deletion, refreshes the vehicle context, and notifies the user', () => {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.delete-vehicle-action')?.click();

    expect(dialog.open).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({ data: { vehicleName: 'Toyota Corolla' } }),
    );
    expect(deleteVehicle).toHaveBeenCalledWith('vehicle-1');
    expect(loadVehicles).toHaveBeenCalledOnce();
    expect(snackBarOpen).toHaveBeenCalledOnce();
  });

  it('opens the vehicle editor with the selected vehicle', () => {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.edit-vehicle-action')?.click();

    expect(dialog.open).toHaveBeenCalledWith(
      AddVehicleDialogComponent,
      expect.objectContaining({ data: { vehicle: vehicles()[0] } }),
    );
  });

  it('does not render a license plate row for an empty plate', () => {
    vehicles.set([{ ...vehicles()[0], licensePlate: '   ' }]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('License plate');
  });
});
