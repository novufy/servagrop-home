import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { gsap } from 'gsap';
import { AnchorLink } from '../anchor-link/anchor-link';

interface NavLink {
  /** Clave de traducción: nav.<grupo>.<key> (o nav.<key> en los links sueltos). */
  key: string;
  /** Ruta dentro de /:lang (ej. 'agro' -> /es/agro). Sin path = página todavía no existe: el click no navega. */
  path?: string;
}
interface NavGroup {
  key: string;
  links: NavLink[];
}

@Component({
  imports: [NgTemplateOutlet, AnchorLink, RouterLink, TranslocoPipe],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly groups: NavGroup[] = [
    { key: 'servagrop', links: [{ key: 'empresa' }, { key: 'mani' }, { key: 'noticias' }] },
    { key: 'produccion', links: [{ key: 'agro', path: 'produccion/agro' }, { key: 'industria' }, { key: 'elaboracion' }] },
    { key: 'comercializacion', links: [{ key: 'productos' }, { key: 'oddis' }, { key: 'mercados' }] },
  ];
  readonly singles: NavLink[] = [{ key: 'sustentabilidad' }, { key: 'trabajo' }];
  readonly langs = [
    { code: 'es', label: 'ESP' },
    { code: 'en', label: 'ENG' },
  ];

  /** Header "achicado" al scrollear. */
  readonly scrolled = signal(false);
  /** Panel del menú mobile. */
  readonly menuOpen = signal(false);
  /** Índice del desplegable de escritorio abierto (uno a la vez). */
  readonly openDd = signal<number | null>(null);
  /** Desplegables del menú mobile abiertos (pueden ser varios). */
  readonly subOpen = signal<ReadonlySet<number>>(new Set());
  protected readonly activeLang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  /** Índice del idioma activo en `langs`: lo manda la URL (/es, /en). */
  readonly lang = computed(() => Math.max(0, this.langs.findIndex((l) => l.code === this.activeLang())));

  constructor() {
    afterNextRender(() => {
      this.scrolled.set(scrollY > 40);
      document.fonts?.ready.then(() => this.placeThumbs());
    });

    // La "píldora" del selector de idioma se mide después de renderizar
    // (el panel mobile recién tiene ancho cuando se abre).
    afterRenderEffect(() => {
      this.lang();
      this.menuOpen();
      this.placeThumbs();
    });

    afterRenderEffect(() => {
      const i = this.openDd();
      const el = i === null ? null : this.host.querySelector(`#dd${i}`);
      if (el && !this.reduced()) {
        gsap.fromTo(el, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' });
      }
    });

    afterRenderEffect(() => {
      if (!this.menuOpen() || this.reduced()) return;
      const panel = this.host.querySelector('#panel');
      if (!panel) return;
      gsap.fromTo(panel, { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
      gsap.fromTo(
        panel.querySelectorAll('.l'),
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: 'power3.out' },
      );
    });
  }

  private reduced(): boolean {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private placeThumbs(): void {
    this.host.querySelectorAll<HTMLElement>('.lang').forEach((l) => {
      const on = l.querySelector<HTMLElement>('[aria-pressed="true"]');
      const th = l.querySelector<HTMLElement>('.th');
      if (!on || !th || !on.offsetWidth) return;
      th.style.width = on.offsetWidth + 'px';
      th.style.transform = `translateX(${on.offsetLeft - 3}px)`;
    });
  }

  /* ---------- eventos globales ---------- */
  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(scrollY > 40);
    this.openDd.set(null);
  }

  @HostListener('window:resize')
  onResize(): void {
    if (innerWidth > 1100 && this.menuOpen()) this.menuOpen.set(false);
    this.placeThumbs();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.openDd.set(null);
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.host.querySelector<HTMLElement>('.burger')?.focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: Event): void {
    const t = e.target as Element;
    if (!t.closest('.dd')) this.openDd.set(null);
    if (this.menuOpen() && !t.closest('.hdr')) this.menuOpen.set(false);
  }

  /* ---------- acciones del template ---------- */
  toggleMenu(e: Event): void {
    e.stopPropagation();
    this.menuOpen.update((v) => !v);
  }

  toggleDd(i: number, e: Event): void {
    e.stopPropagation();
    this.openDd.update((v) => (v === i ? null : i));
  }

  toggleSub(i: number, e: Event): void {
    e.stopPropagation();
    this.subOpen.update((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }

  onPanelClick(e: Event): void {
    if ((e.target as Element).closest('a')) this.menuOpen.set(false);
  }

  /** Comandos del routerLink: ['/', 'es', 'produccion', 'agro']. Cada tramo va separado (un "/" dentro de un tramo se codifica como %2F). */
  link(l: NavLink): string[] | null {
    return l.path ? ['/', this.activeLang(), ...l.path.split('/')] : null;
  }

  onLink(e: Event, l: NavLink): void {
    if (!l.path) e.preventDefault();
  }

  /** Cambiar de idioma = ir a la misma página bajo el otro prefijo (/es/... -> /en/...). */
  setLang(i: number): void {
    const code = this.langs[i].code;
    if (code === this.activeLang()) return;
    this.router.navigateByUrl(this.router.url.replace(/^\/(es|en)(?=[/?#]|$)/, '/' + code));
  }
}
