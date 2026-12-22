import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { from, map, Observable } from 'rxjs';

/**
 * Carga es.json / en.json con import() dinámico: el bundler genera un chunk
 * por idioma y funciona igual en el navegador, en SSR y en el prerender
 * (sin pedidos HTTP).
 */
@Injectable({ providedIn: 'root' })
export class AppTranslocoLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    const file = lang === 'en' ? import('./en.json') : import('./es.json');
    return from(file).pipe(map((m) => m.default as Translation));
  }
}
