import { Component, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AnchorLink } from '../../../shared/anchor-link/anchor-link';
import { initHomeAnimations } from './home.animations';
import { initHomeBehaviors } from './home.behaviors';

@Component({
  imports: [AnchorLink, TranslocoPipe],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {
  private readonly transloco = inject(TranslocoService);

  /** Idioma activo. El template se recrea entero cuando cambia (ver el @for de home.html). */
  readonly lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    // Corre solo en el navegador, después de renderizar, y de nuevo cada vez que cambia el idioma:
    // SplitText parte los títulos en <span>, así que con otro texto hay que volver a armarlos.
    afterRenderEffect((onCleanup) => {
      const lang = this.lang();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Los videos de fondo se reproducen siempre (son decorativos y mudos); "reducir movimiento" solo apaga las animaciones.
      const stopBehaviors = initHomeBehaviors(host, false);
      const stopAnimations = reduced ? undefined : initHomeAnimations(host, lang === 'en' ? 'en-US' : 'es-AR');
      onCleanup(() => {
        stopAnimations?.();
        stopBehaviors();
      });
    });
  }
}
