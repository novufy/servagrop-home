import { CanMatchFn, Routes } from '@angular/router';
import { langResolver } from './core/lang.resolver';
import { DEFAULT_LANG, isLang } from './core/langs';

const langValido: CanMatchFn = (_route, segments) => isLang(segments[0]?.path);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: DEFAULT_LANG },
  {
    path: ':lang',
    canMatch: [langValido],
    resolve: { lang: langResolver },
    loadChildren: () => import('./public/public.routes').then(m => m.PUBLIC_ROUTES),
  },
  // { path: 'admin', loadChildren: () => import('./admin/admin.routes')... },
  { path: '**', redirectTo: DEFAULT_LANG },
];
