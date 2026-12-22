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
 * Animaciones de la página Agro (portadas del <script> de agro.html de la maqueta).
 * Solo se llama en el navegador y sin "reducir movimiento".
 * Devuelve la función que deshace todo.
 */
export function initAgroAnimations(scope: HTMLElement): Cleanup {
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

  const splitWords = (el: Element): Element[] => {
    const s = new SplitText(el, { type: 'lines,words', linesClass: 'sl', mask: 'lines' });
    (s.masks ?? []).forEach((m: Element) => {
      const st = (m as HTMLElement).style;
      st.paddingBottom = '0.18em';
      st.marginBottom = '-0.18em';
    });
    return s.words as Element[];
  };

  /* ---------- disparo por visibilidad ---------- */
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
      // solo timelines de ESTA página (los de otra página/instancia no se tocan)
      if (!(ctx['data'] as unknown[]).includes(t)) return;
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
      /* hero (el header ya está en pantalla: no se vuelve a animar) */
      const h1 = $1('.ag-hero h1');
      const w = h1 ? splitWords(h1) : [];
      gsap
        .timeline({ defaults: { ease: E } })
        .from(w, { yPercent: 110, duration: 1, stagger: 0.05 }, 0.3)
        .from('.ag-hero p', { y: 20, opacity: 0, duration: 0.9 }, 0.7)
        .from('.ag-hero .ph', { clipPath: 'inset(0 0 0 100% round 56px)', duration: 1.3, ease: 'power3.inOut' }, 0.2)
        .from('.ag-hero .ph > *', { scale: 1.2, duration: 1.8, ease: 'power2.out' }, 0.2);

      $('[data-head]').forEach((h) => {
        const tag = h.querySelector('.tag');
        const t = h.querySelector('[data-split]');
        const htl = gsap.timeline({ paused: true, data: { v: h } });
        if (tag) htl.from(tag, { y: 12, opacity: 0, duration: 0.6, ease: E }, 0);
        if (t) htl.from(splitWords(t), { yPercent: 110, duration: 0.9, stagger: 0.035, ease: E }, 0.08);
      });
      $('[data-fade]').forEach((p) => {
        if (p.closest('.ag-hero')) return;
        gsap.from(p, { y: 20, opacity: 0, duration: 0.9, ease: E, paused: true, data: { v: p } });
      });
    });
    d.timeout(() => {
      hookViews();
      sweep();
    }, 0);
  });

  /* ---------- resto (síncronas) ---------- */
  ctx.add(() => {
    /* revelados de fotos */
    $('[data-reveal]').forEach((r) => {
      if (r.closest('.ag-hero')) return;
      const t = gsap.timeline({ paused: true, data: { v: r } });
      t.from(r, { clipPath: 'inset(0 0 100% 0 round 56px)', duration: 1.2, ease: 'power3.inOut' }, 0);
      const media = r.querySelector('img, video');
      if (media) t.from(media, { scale: 1.2, duration: 1.6, ease: E }, 0);
    });

    /* cuatro ejes */
    gsap.from($('.ag-ejes li'), { y: 30, opacity: 0, duration: 0.8, stagger: 0.12, ease: E, paused: true, data: { v: '.ag-ejes .list' } });

    /* tres etapas */
    gsap
      .timeline({ paused: true, data: { v: '.ag-etapas .track' } })
      .from('.ag-etapas .tl .ln', { scaleX: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
      .from('.ag-etapas .tl .dots i', { scale: 0, duration: 0.5, stagger: 0.3, ease: 'back.out(2)' }, 0.1)
      .from('.ag-etapas .card .ph', { clipPath: 'inset(100% 0 0 0)', duration: 1, stagger: 0.15, ease: 'power3.inOut' }, 0.15)
      .from('.ag-etapas .card .ph img', { scale: 1.25, duration: 1.4, stagger: 0.15, ease: E }, 0.15)
      .from('.ag-etapas .card .lb, .ag-etapas .card p', { y: 14, opacity: 0, duration: 0.6, stagger: 0.06, ease: E }, 0.7);

    /* zona: el contorno de la tarjeta del mapa se dibuja con el scroll */
    const c = $1('.ag-zona .mapc');
    const pa = c?.querySelector<SVGPathElement>('.cline path');
    if (c && pa) {
      const build = () => {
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
          `M${x + bl} ${h}H${w - br}A${br} ${br} 0 0 0 ${w} ${h - br}V${y + tr}A${tr} ${tr} 0 0 0 ${w - tr} ${y}H${x + tl}A${tl} ${tl} 0 0 0 ${x} ${y + tl}V${h - bl}` +
            (bl ? `A${bl} ${bl} 0 0 0 ${x + bl} ${h}` : `V${h}`),
        );
      };
      let L = 0;
      const st = { p: 0 };
      const paint = () => {
        pa.style.strokeDasharray = String(L);
        pa.style.strokeDashoffset = String(L * (1 - st.p));
      };
      build();
      L = pa.getTotalLength();
      c.classList.add('draw');
      paint();
      gsap.to(st, { p: 1, ease: 'none', onUpdate: paint, scrollTrigger: { trigger: c, start: 'top bottom', end: 'center center', scrub: 0.6 } });
      const ro = d.observer(
        new ResizeObserver(() => {
          build();
          L = pa.getTotalLength();
          paint();
        }),
      );
      ro.observe(c);
      d.add(() => c.classList.remove('draw'));
    }

    /* buenas prácticas: zoom lento de la foto */
    gsap.fromTo('.ag-bpa .ph .zm', { scale: 1 }, { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.ag-bpa .ph', start: 'top bottom', end: 'bottom top', scrub: true } });
    /* asistencia: parallax */
    gsap.fromTo('.ag-asist [data-parallax]', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.ag-asist .box', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.ag-bpa .card', { x: 40, opacity: 0, duration: 1, ease: E, paused: true, data: { v: '.ag-bpa .card' } });
    gsap.from($('.ag-zona .prov li'), { y: 12, opacity: 0, duration: 0.5, stagger: 0.07, ease: E, paused: true, data: { v: '.ag-zona .prov' } });
    $('[data-card]').forEach((card, i) => {
      gsap.from(card, { y: 40, opacity: 0, duration: 0.8, delay: i * 0.1, ease: E, paused: true, data: { v: '.ct .grid' } });
    });

    hookViews();
    sweep();
  });

  /* ScrollTrigger.refresh cuando terminó de cargar todo */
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
