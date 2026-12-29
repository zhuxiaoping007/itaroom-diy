// Physical positions and deltas share the same quarter-turn. Positions are relative
// to the rotated origin, so no viewport measurement is needed during a drag.
export function studioDelta(x: number, y: number) {
  const turn = document.getElementById('root')?.dataset.turn;
  if (turn === 'cw') return { x: y, y: -x };
  if (turn === 'ccw') return { x: -y, y: x };
  return { x, y };
}

export function localPoint(element: Element, event: { clientX: number; clientY: number }) {
  const rect = element.getBoundingClientRect();
  const x = (event.clientX - rect.left) / Math.max(1, rect.width);
  const y = (event.clientY - rect.top) / Math.max(1, rect.height);
  const turn = document.getElementById('root')?.dataset.turn;
  if (turn === 'cw') return { x: y, y: 1 - x };
  if (turn === 'ccw') return { x: 1 - y, y: x };
  return { x, y };
}

// OrbitControls listens for downs on the canvas and moves on its ownerDocument.
// Only adapt its listeners. R3F picking already uses the canvas-local offsetX/Y.
export function orbitSurface(canvas: HTMLCanvasElement) {
  const listeners = new Map<EventListener, EventListener>();
  function events(target: EventTarget) {
    return {
      addEventListener(type: string, listener: EventListener) {
        if (type !== 'pointerdown' && type !== 'pointermove') {
          target.addEventListener(type, listener);
          return;
        }
        const forward = (event: Event) => {
          const e = event as PointerEvent;
          if (!document.getElementById('root')?.dataset.turn) return listener(e);
          const { x, y } = studioDelta(e.clientX, e.clientY);
          listener(
            new PointerEvent(type, {
              clientX: x,
              clientY: y,
              pointerId: e.pointerId,
              pointerType: e.pointerType,
              button: e.button,
              ctrlKey: e.ctrlKey,
              shiftKey: e.shiftKey,
              metaKey: e.metaKey,
            }),
          );
        };
        listeners.set(listener, forward);
        target.addEventListener(type, forward);
      },
      removeEventListener(type: string, listener: EventListener) {
        target.removeEventListener(type, listeners.get(listener) ?? listener);
        listeners.delete(listener);
      },
    };
  }
  return {
    ...events(canvas),
    ownerDocument: events(canvas.ownerDocument),
    style: canvas.style,
    get clientWidth() {
      return canvas.clientWidth;
    },
    get clientHeight() {
      return canvas.clientHeight;
    },
    getBoundingClientRect: () => canvas.getBoundingClientRect(),
    releasePointerCapture: (id: number) => canvas.releasePointerCapture(id),
  } as unknown as HTMLElement;
}
