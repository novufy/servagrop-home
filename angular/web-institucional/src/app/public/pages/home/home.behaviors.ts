import { Cleanup, Disposables } from '../../../core/dom-utils';

/**
 * Comportamientos chicos de la home (portados de los <script> de la maqueta
 * que no son GSAP). Solo se llama en el navegador. Devuelve la limpieza.
 */
export function initHomeBehaviors(root: HTMLElement, reduced: boolean): Cleanup {
  const d = new Disposables();
  modeloCarousel(root, d);
  innovacionRule(root, d);
  contactoButtons(root, d);
  videos(root, reduced, d);
  return () => d.dispose();
}

/* carrusel mobile de modelo integrado (con arrastre de mouse; en táctil desliza nativo) */
function modeloCarousel(root: HTMLElement, d: Disposables): void {
  const sc = root.querySelector<HTMLElement>('.mi .cards');
  if (!sc) return;
  const ds = Array.from(root.querySelectorAll<HTMLElement>('.mdots button'));
  const cards = Array.from(sc.children) as HTMLElement[];
  if (!cards.length) return;

  const idx = (): number => {
    const l = sc.scrollLeft;
    const pad = parseFloat(getComputedStyle(sc).paddingLeft);
    let best = 0;
    let bd = 1e9;
    cards.forEach((c, i) => {
      const dist = Math.abs(c.offsetLeft - sc.offsetLeft - pad - l);
      if (dist < bd) {
        bd = dist;
        best = i;
      }
    });
    if (sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 4) best = cards.length - 1;
    return best;
  };

  d.on(
    sc,
    'scroll',
    () => {
      const i = idx();
      ds.forEach((dot, j) => dot.setAttribute('aria-current', String(i === j)));
    },
    { passive: true },
  );
  ds.forEach((dot, j) => {
    d.on(dot, 'click', () => sc.scrollTo({ left: cards[j].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' }));
  });

  let down = false;
  let x0 = 0;
  let s0 = 0;
  let moved = false;
  d.on(sc, 'pointerdown', (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    down = true;
    moved = false;
    x0 = e.clientX;
    s0 = sc.scrollLeft;
    sc.classList.add('drag');
  });
  d.on(window, 'pointermove', (e: PointerEvent) => {
    if (!down) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 4) moved = true;
    sc.scrollLeft = s0 - dx;
  });
  d.on(window, 'pointerup', () => {
    if (!down) return;
    down = false;
    const l = sc.scrollLeft;
    sc.classList.remove('drag');
    const i = idx();
    sc.scrollLeft = l;
    sc.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
  });
  d.on(
    sc,
    'click',
    (e: Event) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    },
    true,
  );
  d.on(sc, 'dragstart', (e: Event) => e.preventDefault());
}

/* Innovación: la línea izquierda termina justo en el contorno del círculo */
function innovacionRule(root: HTMLElement, d: Disposables): void {
  const rule = root.querySelector<HTMLElement>('.in .left .rule');
  const pn = root.querySelector<HTMLElement>('.in .peanut');
  const ci = root.querySelector<HTMLElement>('.in .circ');
  if (!rule || !pn || !ci) return;

  const fit = (): void => {
    if (!rule.offsetParent || getComputedStyle(rule.parentElement!).display === 'none') return;
    rule.style.right = 'auto';
    const rr = rule.getBoundingClientRect();
    const pr = pn.getBoundingClientRect();
    const r = ci.offsetWidth / 2;
    const cx = pr.left + pr.width / 2;
    const cy = pr.top + pr.height / 2;
    const dy = rr.top + 8 - cy;
    const x = Math.abs(dy) < r ? cx - Math.sqrt(r * r - dy * dy) : cx - r;
    rule.style.width = Math.max(40, x - rr.left) + 'px';
  };

  fit();
  d.on(window, 'resize', fit);
  if (document.readyState !== 'complete') d.on(window, 'load', fit);
  document.fonts.ready.then(fit);
}

/* Botones de contacto: si el texto pasa a 2 renglones, el botón se ajusta al renglón más largo */
function contactoButtons(root: HTMLElement, d: Disposables): void {
  const btns = Array.from(root.querySelectorAll<HTMLElement>('.ct .btn'));
  if (!btns.length) return;

  const fit = (): void => {
    btns.forEach((b) => {
      b.style.width = '';
      const t = Array.from(b.childNodes)
        .filter((n) => n.nodeType === 3 && n.textContent?.trim())
        .pop();
      if (!t) return;
      const r = document.createRange();
      r.selectNodeContents(t);
      const rs = Array.from(r.getClientRects());
      const tops = new Set(rs.map((x) => Math.round(x.top)));
      if (tops.size < 2) return;
      const cs = getComputedStyle(b);
      const bl = b.getBoundingClientRect().left;
      const right = Math.max(...rs.map((x) => x.right));
      b.style.width = Math.ceil(right - bl + parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth)) + 'px';
    });
  };

  let to: ReturnType<typeof setTimeout>;
  d.on(window, 'resize', () => {
    clearTimeout(to);
    to = setTimeout(fit, 100);
  });
  d.add(() => clearTimeout(to));
  document.fonts.ready.then(fit);
  fit();
}

/* videos: reduced-motion, webm del maní (solo donde se soporta) y autoplay del hero */
function videos(root: HTMLElement, reduced: boolean, d: Disposables): void {
  /* Angular crea los <video> con setAttribute('muted'), pero el autoplay exige la *propiedad* muted */
  root.querySelectorAll<HTMLVideoElement>('video[muted]').forEach((v) => (v.muted = true));

  if (reduced) {
    root.querySelectorAll<HTMLVideoElement>('.tile video').forEach((v) => {
      v.removeAttribute('autoplay');
      v.pause();
    });
  }

  /* maní girando: video webm si el navegador lo soporta (Safari/iOS quedan con la imagen) */
  const im = root.querySelector<HTMLImageElement>('.peanut img.nut');
  if (im) {
    const ua = navigator.userAgent;
    const webkit =
      (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua)) ||
      /iPhone|iPad|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const v = document.createElement('video');
    if (!webkit && v.canPlayType('video/webm; codecs="vp9"')) {
      v.className = 'nut';
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      v.preload = 'metadata';
      v.src = '/img/mani_giro.webm';
      im.replaceWith(v);
      if (!reduced) {
        const io = d.observer(
          new IntersectionObserver(
            (es) => {
              es.forEach((e) => {
                if (e.isIntersecting) v.play()?.catch(() => undefined);
                else v.pause();
              });
            },
            { rootMargin: '200px' },
          ),
        );
        io.observe(v);
      }
    }
  }

  /* hero: autoplay (o quieto si pidieron menos movimiento) */
  const hero = root.querySelector<HTMLVideoElement>('[data-hero-bg] video');
  if (hero) {
    if (reduced) {
      hero.removeAttribute('autoplay');
      hero.pause();
    } else {
      hero.play()?.catch(() => undefined);
    }
  }
}
