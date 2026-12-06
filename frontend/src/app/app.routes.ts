import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./pages/login').then(m => m.LoginComponent) },
  { path: 'home', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/home').then(m => m.HomeComponent) },
  { path: 'wallet', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/wallet').then(m => m.WalletComponent) },
  { path: 'stats', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/stats').then(m => m.StatsComponent) },
  { path: 'profile', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/profile').then(m => m.ProfileComponent) },
  { path: 'trainers', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/trainers').then(m => m.TrainersComponent) },
  { path: 'book', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/book').then(m => m.BookComponent) },
  { path: 'my-bookings', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/my-bookings').then(m => m.MyBookingsComponent) },
  { path: 'admin', canActivate: [roleGuard('admin')], loadComponent: () => import('./pages/admin').then(m => m.AdminComponent) },
  { path: 'admin/team', canActivate: [roleGuard('admin')], loadComponent: () => import('./pages/admin-trainers').then(m => m.AdminTrainersComponent) },
  { path: 'trainer', canActivate: [roleGuard('trainer')], loadComponent: () => import('./pages/trainer-dashboard').then(m => m.TrainerDashboardComponent) },
  
  // Жаңадан қосылған News беті (жүйеге кірген мүшелер немесе кез келген авторизацияланған қолданушы үшін)
  { path: 'search', canActivate: [authGuard], loadComponent: () => import('./pages/global-search').then(m => m.GlobalSearchComponent) },
  { path: 'admin/news', canActivate: [roleGuard('admin')], loadComponent: () => import('./pages/admin-news').then(m => m.AdminNewsComponent) },
  { path: 'news', canActivate: [authGuard], loadComponent: () => import('./pages/news').then(m => m.NewsComponent) },

  // Week 14 new routes; old application routes stay intact.
  { path: 'exercises', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/exercises').then(m => m.ExercisesComponent) },
  { path: 'fitness-plan', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/fitness-plan').then(m => m.FitnessPlanComponent) },
  { path: 'waitlist', canActivate: [roleGuard('member')], loadComponent: () => import('./pages/waitlist').then(m => m.WaitlistComponent) },
  { path: 'trainer-workspace', canActivate: [roleGuard('trainer')], loadComponent: () => import('./pages/trainer-workspace').then(m => m.TrainerWorkspaceComponent) },
  { path: '**', canActivate: [authGuard], loadComponent: () => import('./pages/not-found').then(m => m.NotFoundComponent) },
];