import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { ShellComponent } from './core/layout/shell.component';
import { PlaceholderComponent } from './features/placeholder.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'garage'
      },
      {
        path: 'garage',
        loadComponent: () =>
          import('./features/garage/garage.component').then((module) => module.GarageComponent)
      },
      {
        path: 'dashboard',
        component: PlaceholderComponent,
        data: { titleKey: 'navigation.dashboard' }
      },
      {
        path: 'expenses',
        loadComponent: () =>
          import('./features/expenses/expenses.component').then(
            (module) => module.ExpensesComponent
          )
      },
      {
        path: 'reminders',
        component: PlaceholderComponent,
        data: { titleKey: 'navigation.reminders' }
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'garage'
  }
];
