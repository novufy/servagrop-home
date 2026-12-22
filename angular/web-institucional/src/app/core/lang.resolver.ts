import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Lang } from './langs';

/**
 * Antes de mostrar cualquier página bajo /:lang: carga las traducciones y activa el idioma.
 * (El SEO lo aplica LangService en cada navegación.)
 */
export const langResolver: ResolveFn<Lang> = async (route) => {
  const transloco = inject(TranslocoService);
  const lang = route.paramMap.get('lang') as Lang;
  await firstValueFrom(transloco.load(lang));
  transloco.setActiveLang(lang);
  return lang;
};
