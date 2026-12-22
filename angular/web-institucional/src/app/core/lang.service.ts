import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { LANGS, Lang, isLang } from './langs';
import { SITE_URL } from './site.config';

const OG_LOCALE: Record<Lang, string> = { es: 'es_AR', en: 'en_US' };
const DEFAULT_SEO = 'home';

/**
 * SEO por página e idioma. Cada ruta declara `data: { seo: 'clave' }` y los textos
 * viven en i18n/{es,en}.json bajo `seo.<clave>.title | description | keywords`.
 * Se actualiza solo en cada navegación (también en el prerender / SSR).
 */
@Injectable({ providedIn: 'root' })
export class LangService {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  constructor() {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const lang = e.urlAfterRedirects.split('/')[1];
      if (isLang(lang)) this.apply(lang, e.urlAfterRedirects, this.seoKey());
    });
  }

  /** Clave `seo` de la ruta más profunda activa. */
  private seoKey(): string {
    let r: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let key = DEFAULT_SEO;
    while (r) {
      if (r.data['seo']) key = r.data['seo'];
      r = r.firstChild;
    }
    return key;
  }

  /** Texto SEO de la página; si falta esa clave, cae al de la home. */
  private text(lang: Lang, page: string, field: 'title' | 'description' | 'keywords'): string {
    const get = (p: string) => {
      const k = `seo.${p}.${field}`;
      const v = String(this.transloco.translate(k, {}, lang));
      return v && v !== k ? v : '';
    };
    return get(page) || (field === 'keywords' ? '' : get(DEFAULT_SEO));
  }

  /** `url` es la URL interna del router, por ejemplo "/es/produccion/industria?x=1#y". */
  apply(lang: Lang, url: string, page = DEFAULT_SEO): void {
    this.doc.documentElement.setAttribute('lang', lang);

    const title = this.text(lang, page, 'title');
    const description = this.text(lang, page, 'description');
    const keywords = this.text(lang, page, 'keywords');

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    if (keywords) this.meta.updateTag({ name: 'keywords', content: keywords });
    else this.meta.removeTag("name='keywords'");

    // misma página en cada idioma: /es/produccion/industria  ->  /en/produccion/industria
    const rest = url.split(/[?#]/)[0].replace(/^\/(es|en)(?=\/|$)/, '').replace(/\/$/, '');
    const abs = (l: Lang) => `${SITE_URL}/${l}${rest}`;

    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: abs(lang) });
    this.meta.updateTag({ property: 'og:locale', content: OG_LOCALE[lang] });

    this.doc.head.querySelectorAll('link[data-i18n]').forEach((el) => el.remove());
    this.addLink('canonical', abs(lang));
    LANGS.forEach((l) => this.addLink('alternate', abs(l), l));
    this.addLink('alternate', abs('es'), 'x-default');
  }

  private addLink(rel: string, href: string, hreflang?: string): void {
    const link = this.doc.createElement('link');
    link.setAttribute('rel', rel);
    link.setAttribute('href', href);
    if (hreflang) link.setAttribute('hreflang', hreflang);
    link.setAttribute('data-i18n', '');
    this.doc.head.appendChild(link);
  }
}
