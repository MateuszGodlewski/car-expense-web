import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { map } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { VehicleContextService } from '../state/vehicle-context.service';
import { ThemeService } from '../theme/theme.service';
import { AddVehicleDialogComponent } from '../../features/garage/add-vehicle-dialog.component';

const ADD_VEHICLE_OPTION = '__add_vehicle__';

@Component({
  selector: 'app-shell',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    MatListModule,
    MatSelectModule,
    MatSidenavModule,
    MatToolbarModule,
    MatTooltipModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoPipe
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly vehicleContext = inject(VehicleContextService);
  protected readonly theme = inject(ThemeService);
  private readonly transloco = inject(TranslocoService);
  private readonly dialog = inject(MatDialog);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private hasLoadedVehicles = false;

  protected readonly isHandset = toSignal(
    this.breakpointObserver.observe('(max-width: 767px)').pipe(map((result) => result.matches)),
    { initialValue: false }
  );
  protected readonly sidenavOpened = signal(false);
  protected readonly navigationExpanded = signal(true);
  protected readonly addVehicleOption = ADD_VEHICLE_OPTION;
  protected readonly activeLanguage = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang()
  });

  constructor() {
    effect(() => {
      if (this.auth.isAuthenticated()) {
        if (!this.hasLoadedVehicles) {
          this.hasLoadedVehicles = true;
          this.vehicleContext.loadVehicles();
        }
      } else {
        this.hasLoadedVehicles = false;
      }
    });
  }

  protected toggleSidenav(): void {
    if (this.isHandset()) {
      this.sidenavOpened.update((opened) => !opened);
      return;
    }

    this.navigationExpanded.update((expanded) => !expanded);
  }

  protected closeSidenavOnMobile(): void {
    if (this.isHandset()) {
      this.sidenavOpened.set(false);
    }
  }

  protected toggleLanguage(): void {
    const nextLanguage = this.transloco.getActiveLang() === 'pl' ? 'en' : 'pl';
    this.transloco.setActiveLang(nextLanguage);
  }

  protected onVehicleSelectionChange(event: MatSelectChange): void {
    if (event.value === ADD_VEHICLE_OPTION) {
      this.openAddVehicleDialog();
      return;
    }

    this.vehicleContext.selectVehicle(event.value as string);
  }

  protected openAddVehicleDialog(): void {
    this.dialog.open(AddVehicleDialogComponent, {
      width: '560px',
      maxWidth: '95vw'
    });
  }
}
