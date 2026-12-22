import { Cleanup, Disposables } from '../../../core/dom-utils';

/** Videos, formulario y captcha de la página Agro (partes del <script> de la maqueta que no son animaciones). */
export function initAgroBehaviors(root: HTMLElement, reduced: boolean): Cleanup {
  const d = new Disposables();
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s);

  /* video del hero: autoplay (o quieto con "reducir movimiento") */
  const hero = q<HTMLVideoElement>('.ag-hero video');
  if (hero) {
    hero.muted = true;
    if (reduced) {
      hero.removeAttribute('autoplay');
      hero.pause();
    } else hero.play()?.catch(() => undefined);
  }

  /* video de certificaciones: solo reproduce mientras se ve */
  const cert = q<HTMLVideoElement>('.ag-cert video');
  if (cert && !reduced) {
    cert.muted = true;
    const io = d.observer(
      new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) cert.play()?.catch(() => undefined);
            else cert.pause();
          }),
        { threshold: 0.15 },
      ),
    );
    io.observe(cert);
  }

  /* reCAPTCHA: si el script de Google no está cargado, se muestra el captcha de maqueta */
  d.timeout(() => {
    const r = q('.rc');
    if (r && !r.querySelector('iframe')) r.classList.add('fb');
  }, 3500);

  /* formulario (todavía no envía a ningún lado: valida y muestra el aviso) */
  const f = q<HTMLFormElement>('.frm');
  if (f) {
    d.on(f, 'submit', (e: Event) => {
      e.preventDefault();
      let bad = false;
      f.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[required]').forEach((i) => {
        const ok = !!(i.value || '').trim() && (i.type !== 'email' || /.+@.+\..+/.test(i.value));
        i.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) {
          bad = true;
          i.focus();
        }
      });
      const rc = f.querySelector('.rc');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const gr = (window as any).grecaptcha;
      if (!bad && gr && rc && !rc.classList.contains('fb')) {
        try {
          if (!gr.getResponse()) {
            bad = true;
            rc.classList.add('err');
          } else rc.classList.remove('err');
        } catch {
          /* captcha no listo */
        }
      }
      if (!bad) f.querySelector<HTMLElement>('.ok')!.hidden = false;
    });
  }

  return () => d.dispose();
}
