import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { VehicleResponse, VehiclesService } from '../api';
import { VehicleContextService } from './vehicle-context.service';

describe('VehicleContextService', () => {
  const vehicles: VehicleResponse[] = [
    { id: 'vehicle-1', make: 'Toyota', model: 'Corolla' },
    { id: 'vehicle-2', make: 'Ford', model: 'Focus' }
  ];

  let vehiclesApi: { getUserVehicles: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    vehiclesApi = {
      getUserVehicles: vi.fn(() => of({ content: vehicles }))
    };

    TestBed.configureTestingModule({
      providers: [
        VehicleContextService,
        {
          provide: VehiclesService,
          useValue: vehiclesApi
        }
      ]
    });
  });

  it('loads vehicles and selects the first vehicle by default', () => {
    const service = TestBed.inject(VehicleContextService);

    service.loadVehicles();

    expect(vehiclesApi.getUserVehicles).toHaveBeenCalledOnce();
    expect(service.vehicles()).toEqual(vehicles);
    expect(service.selectedVehicleId()).toBe('vehicle-1');
    expect(service.selectedVehicle()).toEqual(vehicles[0]);
    expect(localStorage.getItem('carexpense_selected_vehicle_id')).toBe('vehicle-1');
  });

  it('restores a saved vehicle when it still exists', () => {
    localStorage.setItem('carexpense_selected_vehicle_id', 'vehicle-2');
    const service = TestBed.inject(VehicleContextService);

    service.loadVehicles();

    expect(service.selectedVehicleId()).toBe('vehicle-2');
    expect(service.selectedVehicle()).toEqual(vehicles[1]);
  });

  it('accepts the generated array response shape', () => {
    vehiclesApi.getUserVehicles.mockReturnValue(of(vehicles));
    const service = TestBed.inject(VehicleContextService);

    service.loadVehicles();

    expect(service.vehicles()).toEqual(vehicles);
  });

  it('adds a vehicle and selects it', () => {
    const service = TestBed.inject(VehicleContextService);
    const vehicle: VehicleResponse = { id: 'vehicle-3', make: 'Tesla', model: 'Model 3' };

    service.addVehicleToState(vehicle);

    expect(service.vehicles()).toEqual([vehicle]);
    expect(service.selectedVehicleId()).toBe('vehicle-3');
  });
});
