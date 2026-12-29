import { Dashboard, requireSession } from './dashboard';
import { Routes } from '@angular/router';
import { Login } from './login';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [requireSession] },
];
