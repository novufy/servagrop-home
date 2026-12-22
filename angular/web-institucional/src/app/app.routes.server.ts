import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    // /es y /en se generan en el build; el resto (detalle de novedades, etc.) se renderiza en el servidor
    path: ':lang',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => [{ lang: 'es' }, { lang: 'en' }],
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];
