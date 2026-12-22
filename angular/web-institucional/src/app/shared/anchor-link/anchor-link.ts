import { Directive } from '@angular/core';

/**
 * Links internos de la maqueta (href="#productos", href="#top", href="#").
 *
 * Con <base href="/"> un href que empieza con "#" navega a "/#..." y recarga la
 * página. Esta directiva lo reemplaza por scroll al elemento (igual que el
 * ancla nativa, respetando el scroll-behavior del CSS), y deja quieto el "#"
 * de las páginas que todavía no existen (el data-nolink de la maqueta).
 */
@Directive({
  // Angular no admite href^="#" en selectores: se matchea a[href] y se filtra en el click.
  selector: 'a[href]',
  host: { '(click)': 'onClick($event)' },
})
export class AnchorLink {
  onClick(e: MouseEvent): void {
    const a = e.currentTarget as HTMLAnchorElement;
    const href = a.getAttribute('href') ?? '';
    if (!href.startsWith('#')) return;

    e.preventDefault();
    if (href === '#') return;

    document.getElementById(href.slice(1))?.scrollIntoView();
  }
}
