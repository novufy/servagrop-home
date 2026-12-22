import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () =>
            import('./layout/public-layout/public-layout').then(m => m.PublicLayout),
        children: [
            {
                path: '', pathMatch: 'full',
                data: { seo: 'home' },
                loadComponent: () => import('./pages/home/home').then(m => m.Home)
            },
            {
                path: 'produccion/agro', pathMatch: 'full',
                data: { seo: 'agro' },
                loadComponent: () => import('./pages/agro/agro').then(m => m.Agro)
            },
        ],
    },
];