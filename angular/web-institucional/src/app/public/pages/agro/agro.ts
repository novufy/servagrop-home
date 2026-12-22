import { Component, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { AnchorLink } from '../../../shared/anchor-link/anchor-link';
import { initAgroAnimations } from './agro.animations';
import { initAgroBehaviors } from './agro.behaviors';

@Component({
  imports: [AnchorLink, TranslocoPipe],
  selector: 'app-agro',
  styleUrl: './agro.css',
  templateUrl: './agro.html',
})
export class Agro {
  private readonly transloco = inject(TranslocoService);

  /** Idioma activo. El template se recrea entero cuando cambia (ver el @for de agro.html). */
  readonly lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    // Solo en el navegador, después de renderizar; se repite al cambiar de idioma
    // (SplitText parte los títulos en <span>, con otro texto hay que rearmarlos).
    afterRenderEffect((onCleanup) => {
      this.lang();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Los videos de fondo se reproducen siempre (son decorativos y mudos); "reducir movimiento" solo apaga las animaciones.
      const stopBehaviors = initAgroBehaviors(host, false);
      const stopAnimations = reduced ? undefined : initAgroAnimations(host);
      onCleanup(() => {
        stopAnimations?.();
        stopBehaviors();
      });
    });
  }
}
