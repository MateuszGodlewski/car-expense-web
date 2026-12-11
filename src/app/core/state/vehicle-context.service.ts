import { computed, DOCUMENT, inject, Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { finalize } from 'rxjs';

import { VehiclesService, VehicleResponse } from '../api';

const SELECTED_VEHICLE_STORAGE_KEY = 'carexpense_selected_vehicle_id';

@Injectable({ providedIn: 'root' })
export class VehicleContextService {
  private readonly document = inject(DOCUMENT);
  private readonly vehiclesApi = inject(VehiclesService);
  private readonly vehiclesState = signal<VehicleResponse[]>([]);
  private readonly loadingState = signal(false);

  readonly vehicles: Signal<VehicleResponse[]> = this.vehiclesState.asReadonly();
  readonly selectedVehicleId: WritableSignal<string | null> = signal(this.readSelectedVehicleId());
  readonly selectedVehicle: Signal<VehicleResponse | null> = computed(() => {
    const selectedId = this.selectedVehicleId();
    return this.vehicles().find((vehicle) => vehicle.id === selectedId) ?? null;
  });
  readonly loading: Signal<boolean> = this.loadingState.asReadonly();

  loadVehicles(): void {
    this.loadingState.set(true);

    this.vehiclesApi
      .getUserVehicles()
      .pipe(finalize(() => this.loadingState.set(false)))
      .subscribe({
        next: (response) => {
          const vehicles = this.extractVehicles(response);
          this.vehiclesState.set(vehicles);
          this.resolveSelectedVehicle(vehicles);
        },
        error: (error: unknown) => {
          console.error('Failed to load vehicles.', error);
        }
      });
  }

  selectVehicle(id: string): void {
    if (!this.vehicles().some((vehicle) => vehicle.id === id)) {
      return;
    }

    this.selectedVehicleId.set(id);
    this.document.defaultView?.localStorage.setItem(SELECTED_VEHICLE_STORAGE_KEY, id);
  }

  addVehicleToState(vehicle: VehicleResponse): void {
    this.vehiclesState.update((vehicles) => [...vehicles, vehicle]);

    if (vehicle.id) {
      this.selectVehicle(vehicle.id);
    }
  }

  private resolveSelectedVehicle(vehicles: VehicleResponse[]): void {
    const savedVehicleId = this.selectedVehicleId();
    const savedVehicleExists = vehicles.some((vehicle) => vehicle.id === savedVehicleId);
    const nextVehicleId = savedVehicleExists ? savedVehicleId : (vehicles[0]?.id ?? null);

    this.selectedVehicleId.set(nextVehicleId);

    if (nextVehicleId) {
      this.document.defaultView?.localStorage.setItem(SELECTED_VEHICLE_STORAGE_KEY, nextVehicleId);
    } else {
      this.document.defaultView?.localStorage.removeItem(SELECTED_VEHICLE_STORAGE_KEY);
    }
  }

  private readSelectedVehicleId(): string | null {
    return this.document.defaultView?.localStorage.getItem(SELECTED_VEHICLE_STORAGE_KEY) ?? null;
  }

  private extractVehicles(response: unknown): VehicleResponse[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (
      typeof response === 'object' &&
      response !== null &&
      'content' in response &&
      Array.isArray(response.content)
    ) {
      return response.content.filter(
        (vehicle): vehicle is VehicleResponse =>
          typeof vehicle === 'object' && vehicle !== null
      );
    }

    console.error('Unexpected vehicles response.', response);
    return [];
  }
}
