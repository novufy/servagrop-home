export type Cleanup = () => void;

/**
 * Junta listeners, observers y timers para soltarlos todos de una vez cuando
 * el componente se destruye (la maqueta original nunca salía de la página,
 * en Angular sí hay que limpiar).
 */
export class Disposables {
  private fns: Cleanup[] = [];

  add(fn: Cleanup): void {
    this.fns.push(fn);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(target: EventTarget, type: string, fn: (e: any) => void, opts?: boolean | AddEventListenerOptions): void {
    target.addEventListener(type, fn, opts);
    this.fns.push(() => target.removeEventListener(type, fn, opts));
  }

  observer<T extends { disconnect(): void }>(o: T): T {
    this.fns.push(() => o.disconnect());
    return o;
  }

  timeout(fn: () => void, ms: number): void {
    const id = setTimeout(fn, ms);
    this.fns.push(() => clearTimeout(id));
  }

  dispose(): void {
    const all = this.fns;
    this.fns = [];
    all.forEach((f) => f());
  }
}
