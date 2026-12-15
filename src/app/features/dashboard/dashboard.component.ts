import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip
} from 'chart.js';
import { finalize, forkJoin } from 'rxjs';

import {
  AnalyticsControllerService,
  CategoryCost,
  MonthlyCost,
  ReminderControllerService,
  ReminderResponse,
  Summary
} from '../../core/api';
import { VehicleContextService } from '../../core/state/vehicle-context.service';
import { ThemeService } from '../../core/theme/theme.service';
import { ApiError } from '../../core/api-error';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Legend,
  LinearScale,
  Tooltip
);

@Component({
  selector: 'app-dashboard',
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    RouterLink,
    TranslocoPipe
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  private readonly analyticsApi = inject(AnalyticsControllerService);
  private readonly reminderApi = inject(ReminderControllerService);
  private readonly transloco = inject(TranslocoService);
  private readonly theme = inject(ThemeService);
  protected readonly vehicleContext = inject(VehicleContextService);

  private readonly categoryCanvas = viewChild<ElementRef<HTMLCanvasElement>>('categoryChart');
  private readonly monthlyCanvas = viewChild<ElementRef<HTMLCanvasElement>>('monthlyChart');
  private categoryChart?: Chart;
  private monthlyChart?: Chart;

  readonly summary = signal<Summary | null>(null);
  readonly monthlyCosts = signal<MonthlyCost[]>([]);
  readonly reminders = signal<ReminderResponse[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<ApiError | null>(null);
  protected readonly activeLanguage = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang()
  });
  readonly hasVehicle = computed(() => this.vehicleContext.selectedVehicle() !== null);
  readonly upcomingReminders = computed(() =>
    this.reminders()
      .filter((reminder) => reminder.status !== 'COMPLETED')
      .slice(0, 5)
  );

  protected formatDueOdometer(odometerKm: number): string {
    const locale = this.activeLanguage() === 'pl' ? 'pl-PL' : 'en-US';
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(odometerKm);
  }

  constructor() {
    effect(() => {
      const vehicleId = this.vehicleContext.selectedVehicleId();
      if (vehicleId) {
        this.loadDashboard(vehicleId);
      } else {
        this.clearDashboard();
      }
    });

    effect(() => {
      this.theme.isDark();
      const summary = this.summary();
      const monthlyCosts = this.monthlyCosts();
      const categoryCanvas = this.categoryCanvas();
      const monthlyCanvas = this.monthlyCanvas();

      if (categoryCanvas && summary) {
        this.renderCategoryChart(categoryCanvas.nativeElement, summary.categories ?? []);
      }
      if (monthlyCanvas && monthlyCosts.length > 0) {
        this.renderMonthlyChart(monthlyCanvas.nativeElement, monthlyCosts);
      }
    });
  }

  private loadDashboard(vehicleId: string): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      summary: this.analyticsApi.summary(vehicleId),
      monthlyCosts: this.analyticsApi.monthly(vehicleId),
      reminders: this.reminderApi.list(vehicleId)
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ summary, monthlyCosts, reminders }) => {
          this.summary.set(summary);
          this.monthlyCosts.set(monthlyCosts);
          this.reminders.set(reminders);
        },
        error: (error: ApiError) => this.loadError.set(error)
      });
  }

  protected retry(): void {
    const vehicleId = this.vehicleContext.selectedVehicleId();
    if (vehicleId) {
      this.loadDashboard(vehicleId);
    }
  }

  private clearDashboard(): void {
    this.summary.set(null);
    this.monthlyCosts.set([]);
    this.reminders.set([]);
    this.loadError.set(null);
    this.categoryChart?.destroy();
    this.monthlyChart?.destroy();
  }

  private renderCategoryChart(canvas: HTMLCanvasElement, categories: CategoryCost[]): void {
    const colors = this.chartColors();
    this.categoryChart?.destroy();
    this.categoryChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: categories.map((category) =>
          this.transloco.translate(`dashboard.categories.${category.category ?? 'OTHER'}`)
        ),
        datasets: [
          {
            data: categories.map((category) => category.amount ?? 0),
            backgroundColor: ['#2563eb', '#7c3aed', '#0891b2', '#f59e0b', '#10b981', '#64748b']
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: colors.text }
          },
          tooltip: {
            titleColor: colors.text,
            bodyColor: colors.text
          }
        }
      }
    });
  }

  private renderMonthlyChart(canvas: HTMLCanvasElement, monthlyCosts: MonthlyCost[]): void {
    const colors = this.chartColors();
    this.monthlyChart?.destroy();
    this.monthlyChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: monthlyCosts.map((item) => item.month ?? ''),
        datasets: [
          {
            label: this.transloco.translate('dashboard.monthlyExpenses'),
            data: monthlyCosts.map((item) => item.amount ?? 0),
            backgroundColor: '#2563eb',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: { color: colors.text },
            grid: { color: colors.grid }
          },
          y: {
            beginAtZero: true,
            ticks: { color: colors.text },
            grid: { color: colors.grid }
          }
        },
        plugins: {
          legend: {
            labels: { color: colors.text }
          },
          tooltip: {
            titleColor: colors.text,
            bodyColor: colors.text
          }
        }
      }
    });
  }

  private chartColors(): { text: string; grid: string } {
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue('--mat-sys-on-surface').trim(),
      grid: styles.getPropertyValue('--mat-sys-outline-variant').trim()
    };
  }
}
