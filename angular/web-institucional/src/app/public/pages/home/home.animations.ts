import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Cleanup, Disposables } from '../../../core/dom-utils';

interface ViewItem {
  t: gsap.core.Animation;
  els: Element[];
  done: boolean;
}

const E = 'power3.out';

/**
 * Animaciones de la home (portadas del <script> de la maqueta).
 * Solo se llama en el navegador, y solo si el usuario NO pidió reducir movimiento.
 * Devuelve la función que deshace todo (tweens, ScrollTriggers, listeners, observers).
 */
export function initHomeAnimations(scope: HTMLElement, locale = 'es-AR'): Cleanup {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const d = new Disposables();
  const ctx = gsap.context(() => undefined, scope);
  let alive = true;
  d.add(() => {
    alive = false;
    ctx.revert();
  });

  const $ = (sel: string): HTMLElement[] => Array.from(scope.querySelectorAll<HTMLElement>(sel));
  const $1 = (sel: string): HTMLElement | null => scope.querySelector<HTMLElement>(sel);
  const toEls = (v: unknown): Element[] => (typeof v === 'string' ? $(v) : (gsap.utils.toArray(v as gsap.TweenTarget) as Element[]));

  /* titulares: palabras con máscara */
  const splitWords = (el: Element): Element[] => {
    const s = new SplitText(el, { type: 'lines,words', linesClass: 'sl', mask: 'lines' });
    (s.masks ?? []).forEach((m: Element) => {
      const st = (m as HTMLElement).style;
      st.paddingBottom = '0.18em';
      st.marginBottom = '-0.18em';
    });
    return s.words as Element[];
  };

  /* ---------- disparo por visibilidad (IntersectionObserver) ---------- */
  const pend: ViewItem[] = [];
  const hooked = new WeakSet<object>();

  const imgsOf = (it: ViewItem): HTMLImageElement[] => {
    const a: HTMLImageElement[] = [];
    it.els.forEach((e) => {
      if (e instanceof HTMLImageElement) a.push(e);
      e.querySelectorAll?.('img').forEach((i) => a.push(i));
    });
    return a;
  };

  /* el bloque se anima recién cuando sus fotos están listas (máx. 1,5 s de espera) */
  const go = (it: ViewItem): void => {
    if (!alive) return;
    const im = imgsOf(it).filter((i) => !i.complete || !i.naturalWidth);
    if (!im.length) {
      it.t.play();
      return;
    }
    im.forEach((i) => (i.loading = 'eager'));
    let done = false;
    const fire = () => {
      if (done || !alive) return;
      done = true;
      it.t.play();
    };
    Promise.all(im.map((i) => (i.decode ? i.decode().catch(() => undefined) : Promise.resolve()))).then(fire);
    d.timeout(fire, 1500);
  };

  const hookViews = (): void => {
    gsap.globalTimeline.getChildren(false, true, true).forEach((t) => {
      if (!t.data || !t.data.v || hooked.has(t)) return;
      hooked.add(t);
      const els = toEls(t.data.v);
      if (!els.length) {
        t.play();
        return;
      }
      const item: ViewItem = { t, els, done: false };
      pend.push(item);
      const io = d.observer(
        new IntersectionObserver(
          (en) => {
            if (item.done) return;
            if (en.some((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)) {
              item.done = true;
              go(item);
              io.disconnect();
            }
          },
          { rootMargin: '0px 0px -8% 0px' },
        ),
      );
      /* las fotos empiezan a cargar bastante antes de llegar al bloque */
      const pre = d.observer(
        new IntersectionObserver(
          (en) => {
            if (en.some((e) => e.isIntersecting)) {
              imgsOf(item).forEach((i) => (i.loading = 'eager'));
              pre.disconnect();
            }
          },
          { rootMargin: '0px 0px 150% 0px' },
        ),
      );
      els.forEach((e) => {
        io.observe(e);
        pre.observe(e);
      });
    });
  };

  const sweep = (): void => {
    pend.forEach((it) => {
      if (it.done) return;
      const r = it.els[0].getBoundingClientRect();
      if (r.top < innerHeight * 0.95) {
        it.done = true;
        go(it);
      }
    });
  };
  d.on(window, 'scroll', sweep, { passive: true });

  /* ---------- arranque: cuando las fuentes están listas ---------- */
  document.fonts.ready.then(() => {
    if (!alive) return;
    ctx.add(() => {
      /* hero */
      const h1 = $1('.hero h1');
      const w = h1 ? splitWords(h1) : [];
      const bar = document.querySelector('.hdr .bar');
      const tl = gsap.timeline({ defaults: { ease: E } });
      // la maqueta apunta a un <img> que ya no existe (el fondo es un <video>): se mantiene sin efecto
      if ($('[data-hero-bg] img').length) tl.from('[data-hero-bg] img', { scale: 1.12, duration: 2.2, ease: 'power2.out' }, 0);
      if (bar) tl.from(bar, { y: -30, opacity: 0, duration: 0.9 }, 0.2);
      tl.from(w, { yPercent: 110, duration: 1, stagger: 0.05 }, 0.35).from(
        '.hero .down',
        { scale: 0.6, opacity: 0, duration: 0.7, ease: 'back.out(1.7)' },
        0.9,
      );
      gsap.to('[data-hero-bg] > *', {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });

      /* cabezales de sección */
      $('[data-head]').forEach((h) => {
        const tag = h.querySelector('.tag');
        const t = h.querySelector('[data-split]');
        const htl = gsap.timeline({ paused: true, data: { v: h } });
        if (tag) htl.from(tag, { y: 12, opacity: 0, duration: 0.6, ease: E }, 0);
        if (t) htl.from(splitWords(t), { yPercent: 110, duration: 0.9, stagger: 0.035, ease: E }, 0.08);
      });
      $('.od .txt h2').forEach((t) => {
        gsap.from(splitWords(t), { yPercent: 110, duration: 0.9, stagger: 0.035, ease: E, paused: true, data: { v: t } });
      });
      $('[data-fade]').forEach((p) => {
        gsap.from(p, { y: 20, opacity: 0, duration: 0.9, ease: E, paused: true, data: { v: p } });
      });
    });
    d.timeout(() => {
      hookViews();
      sweep();
    }, 0);
  });

  /* ---------- resto de las animaciones (síncronas) ---------- */
  ctx.add(() => {
    /* modelo integrado: línea de tiempo + tarjetas */
    const mi = gsap.timeline({ paused: true, data: { v: '.mi .track' } });
    mi.from('.tl .ln', { scaleX: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
      .from('.tl .dots i', { scale: 0, duration: 0.5, stagger: 0.22, ease: 'back.out(2)' }, 0.1)
      .from('.mi .card .ph', { clipPath: 'inset(100% 0 0 0)', duration: 1, stagger: 0.12, ease: 'power3.inOut' }, 0.15)
      .from('.mi .card .ph img', { scale: 1.25, duration: 1.4, stagger: 0.12, ease: E }, 0.15)
      .from('.mi .card .lb', { y: 14, opacity: 0, duration: 0.6, stagger: 0.08, ease: E }, 0.7);

    /* capacidad: revelado + conteo */
    $('[data-tile]').forEach((t, i) => {
      gsap.from(t, {
        clipPath: 'inset(0 0 100% 0 round 57px)',
        duration: 1.1,
        ease: 'power3.inOut',
        delay: (i % 2) * 0.12,
        paused: true,
        data: { v: t },
      });
      const media = t.querySelector('.ph img, .ph video');
      if (media) {
        gsap.from(media, { scale: 1.2, duration: 1.6, ease: E, delay: (i % 2) * 0.12, paused: true, data: { v: t } });
      }
    });
    const nf = new Intl.NumberFormat(locale);
    $('[data-count]').forEach((el) => {
      const end = +(el.getAttribute('data-count') ?? 0);
      const o = { v: 0 };
      gsap.to(o, {
        v: end,
        duration: end > 100 ? 2 : 1.2,
        ease: 'power2.out',
        paused: true,
        data: { v: el },
        onUpdate: () => {
          el.textContent = nf.format(Math.round(o.v));
        },
      });
    });

    /* mapa: fondo y bordes aparecen; los países se encienden al scrollear, después de las tarjetas de capacidad */
    gsap.from('[data-map] img', { opacity: 0, duration: 1.1, ease: E, paused: true, data: { v: '[data-map]' } });
    const paises = $('.mapsvg > *');
    const mapTl = gsap.timeline({ paused: true });
    mapTl.fromTo(paises, { opacity: 0 }, { opacity: 1, duration: 1, stagger: 0.32, ease: 'power1.inOut' });
    const canScroll = (document.scrollingElement || document.documentElement).scrollHeight > innerHeight + 200;
    if (canScroll) {
      ScrollTrigger.create({ trigger: '.exp .stage', start: 'top 80%', end: 'bottom bottom', scrub: 0.6, animation: mapTl });
    } else {
      const mapEl = $1('[data-map]');
      if (mapEl) {
        const mio = d.observer(
          new IntersectionObserver(
            (en) => {
              if (en[0].isIntersecting) {
                mapTl.duration(4).play();
                mio.disconnect();
              }
            },
            { rootMargin: '0px 0px -45% 0px' },
          ),
        );
        mio.observe(mapEl);
      }
    }
    gsap.from('.exp .card', { x: -40, opacity: 0, duration: 1, ease: E, paused: true, data: { v: '.exp .card' } });

    /* línea del contenedor de exportación: se dibuja desde la esquina recta */
    const c = $1('.exp .card');
    const pa = c?.querySelector<SVGPathElement>('.cline path');
    if (c && pa) {
      const build = (): number => {
        const w = c.offsetWidth + 1;
        const h = c.offsetHeight + 1;
        const cs = getComputedStyle(c);
        const x = 0.5;
        const y = 0.5;
        const tl = parseFloat(cs.borderTopLeftRadius);
        const tr = parseFloat(cs.borderTopRightRadius);
        const br = parseFloat(cs.borderBottomRightRadius);
        const bl = parseFloat(cs.borderBottomLeftRadius);
        pa.setAttribute(
          'd',
          'M' + x + ' ' + (h - bl) + 'V' + (y + tl) +
            'A' + tl + ' ' + tl + ' 0 0 1 ' + (x + tl) + ' ' + y +
            'H' + (w - tr) +
            'A' + tr + ' ' + tr + ' 0 0 1 ' + w + ' ' + (y + tr) +
            'V' + (h - br) +
            'A' + br + ' ' + br + ' 0 0 1 ' + (w - br) + ' ' + h +
            'H' + (x + bl) +
            (bl ? 'A' + bl + ' ' + bl + ' 0 0 1 ' + x + ' ' + (h - bl) : 'V' + (h - bl)),
        );
        return pa.getTotalLength();
      };
      c.classList.add('draw');
      const L = build();
      gsap.set(pa, { strokeDasharray: L, strokeDashoffset: L });
      const tw = gsap.to(pa, {
        strokeDashoffset: 0,
        duration: 1.8,
        ease: 'power2.inOut',
        paused: true,
        data: { v: c },
        onComplete: () => {
          pa.style.strokeDasharray = 'none';
        },
      });
      const ro = d.observer(
        new ResizeObserver(() => {
          const l = build();
          if (tw.progress() === 0 && !tw.isActive()) {
            gsap.set(pa, { strokeDasharray: l, strokeDashoffset: l });
            tw.invalidate();
          }
        }),
      );
      ro.observe(c);
    }

    /* producción en origen */
    gsap.from('.pcard', { y: 60, opacity: 0, duration: 1, stagger: 0.1, ease: E, paused: true, data: { v: '.po .cards' } });
    $('.pcard .ph img').forEach((im) => {
      gsap.fromTo(
        im,
        { yPercent: -6 },
        {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: { trigger: im.closest('.pcard'), start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    });

    /* productos */
    gsap.from('.pr .prod', {
      y: 40,
      opacity: 0,
      duration: 0.8,
      stagger: { each: 0.06, grid: 'auto', from: 'start' },
      ease: E,
      paused: true,
      data: { v: '.pr .grid' },
    });

    /* revelados genéricos */
    $('[data-reveal]').forEach((r) => {
      gsap.from(r, { clipPath: 'inset(0 100% 0 0)', duration: 1.3, ease: 'power3.inOut', paused: true, data: { v: r } });
    });
    $('[data-card]').forEach((card, i) => {
      gsap.from(card, { y: 40, opacity: 0, duration: 0.8, delay: i * 0.1, ease: E, paused: true, data: { v: '.ct .grid' } });
    });
    gsap.from('.news', { y: 50, opacity: 0, duration: 0.9, stagger: 0.12, ease: E, paused: true, data: { v: '.nw .grid' } });

    /* sustentabilidad: parallax + líneas */
    gsap.fromTo(
      '.su [data-parallax]',
      { yPercent: -6 },
      { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.su .box', start: 'top bottom', end: 'bottom top', scrub: true } },
    );
    const su = gsap.timeline({ paused: true, data: { v: '.su .items' } });
    su.fromTo('.su .items li', { '--sx': 0 }, { '--sx': 1, duration: 1, stagger: 0.12, ease: 'power2.inOut' }, 0).from(
      '.su .items li',
      { y: 24, opacity: 0, duration: 0.8, stagger: 0.12, ease: E },
      0.2,
    );

    /* innovación: maní flotante + conectores */
    const inn = gsap.timeline({ paused: true, data: { v: '.in .stage' } });
    inn
      .from('.in .circ', { scale: 0, duration: 1, ease: 'back.out(1.4)' }, 0)
      .from('.in [data-draw]', { scaleX: 0, duration: 1, ease: 'power2.inOut' }, 0.3)
      .from('.in .bx', { x: 30, opacity: 0, duration: 0.7, stagger: 0.12, ease: E }, 0.5)
      .from('.in .left p, .in .left .btn', { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: E }, 0.4);

    hookViews();
    sweep();
  });

  /* ScrollTrigger.refresh cuando todo terminó de cargar (fuentes, imágenes) */
  const rf = (() => {
    let rt: ReturnType<typeof setTimeout>;
    return () => {
      clearTimeout(rt);
      rt = setTimeout(() => ScrollTrigger.refresh(), 150);
    };
  })();
  if (document.readyState === 'complete') rf();
  else d.on(window, 'load', rf);
  document.fonts.ready.then(() => {
    if (alive) d.timeout(rf, 60);
  });
  $('img').forEach((im) => {
    if (!(im as HTMLImageElement).complete) d.on(im, 'load', rf, { once: true });
  });

  return () => d.dispose();
}
