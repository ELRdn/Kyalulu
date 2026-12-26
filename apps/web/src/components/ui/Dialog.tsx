import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Button from "./Button";
import Icon from "./Icon";
import "./ui.css";

/** A centered dialog. With `sheet`, phones get a bottom sheet instead and `width` sets the PC width (docs/MOBILE_UX_SPEC.md §5.9). */
export default function Dialog({ open, onClose, children, labelledBy, label, wide = false, contentClassName, overlayClassName, sheet = false, width, dismissLabel }: {
  open: boolean; onClose: () => void; children: ReactNode; labelledBy?: string; label?: string;
  wide?: boolean; contentClassName?: string; overlayClassName?: string; sheet?: boolean;
  width?: number; dismissLabel?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; start: number; time: number } | null>(null);
  const closing = useRef<Animation | null>(null);
  function dismiss() {
    if (closing.current) return;
    const el = panel.current;
    const overlay = ref.current;
    if (!dismissLabel || !el?.animate || !overlay?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    const down = sheet && matchMedia('(max-width: 767px)').matches;
    const timing = { duration: 145, easing: 'ease-in', fill: 'forwards' } as const;
    // Fade the whole overlay so the backdrop and panel disappear on the same frame.
    const animation = overlay.animate([{ opacity: getComputedStyle(overlay).opacity }, { opacity: 0 }], timing);
    el.animate([
      { transform: getComputedStyle(el).transform },
      { transform: down ? 'translateY(56px)' : 'scale(.97)' },
    ], timing);
    closing.current = animation;
    animation.onfinish = () => {
      closing.current = null;
      if (ref.current?.open) onClose();
    };
  }
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    const focusable = dialog.querySelector<HTMLElement>("[data-autofocus]") ?? dialog.querySelector<HTMLElement>("button, [href], input, select, textarea");
    focusable?.focus({ preventScroll: true });
    return () => {
      closing.current?.cancel();
      closing.current = null;
      drag.current = null;
      dialog.close();
      previous?.focus?.({ preventScroll: true });
    };
  }, [open]);
  if (!open) return null;
  return (
    <dialog ref={ref} className={`${overlayClassName ?? "k-dialog-overlay"}${sheet ? " is-sheet" : ""}`} aria-modal="true" aria-labelledby={labelledBy} aria-label={label} onCancel={(e) => { e.preventDefault(); dismiss(); }} onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}>
      <div ref={panel} className={`${contentClassName ?? `k-dialog ${wide ? "k-dialog--wide" : ""}`}${sheet ? " k-dialog--sheet" : ""}`} style={width ? { maxWidth: width } : undefined}>
        {dismissLabel && <>
          {sheet && <div className="k-dialog-grip" aria-hidden="true"
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0 || closing.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { id: event.pointerId, start: event.clientY, time: event.timeStamp };
            }}
            onPointerMove={event => {
              if (drag.current?.id !== event.pointerId || !panel.current) return;
              panel.current.style.translate = `0 ${Math.max(0, event.clientY - drag.current.start)}px`;
            }}
            onPointerUp={event => {
              const gesture = drag.current;
              if (gesture?.id !== event.pointerId) return;
              const distance = event.clientY - gesture.start;
              if (distance > 92 || (distance > 38 && distance / (event.timeStamp - gesture.time) > .5)) dismiss();
            }}
            onLostPointerCapture={event => {
              if (drag.current?.id !== event.pointerId) return;
              drag.current = null;
              const el = panel.current;
              if (!el || closing.current) return;
              const translate = el.style.translate;
              el.style.translate = '';
              if (translate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                el.animate?.([{ translate }, { translate: '0 0' }], { duration: 180, easing: 'ease-out' });
              }
            }} />}
          <button className="k-dialog-close" type="button" onClick={dismiss} aria-label={dismissLabel}>
            <Icon name="close" size={20} />
          </button>
        </>}
        {children}
      </div>
    </dialog>
  );
}

export type ConfirmOptions = { title: string; description?: ReactNode; confirmLabel?: string; cancelLabel?: string; danger?: boolean };

/** window.confirm の置き換え。`await confirm({...})` で利用者の選択を受け取る。 */
export function useConfirm(): [ReactNode, (options: ConfirmOptions) => Promise<boolean>] {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...options, resolve })), []);
  const close = useCallback(
    (value: boolean) => {
      state?.resolve(value);
      setState(null);
    },
    [state],
  );
  const cancel = useCallback(() => close(false), [close]);
  const element = (
    <Dialog open={!!state} onClose={cancel} labelledBy="k-confirm-title">
      {state && (
        <div className="k-confirm">
          <h2 id="k-confirm-title" className="k-confirm__title">
            {state.title}
          </h2>
          {state.description && <div className="k-confirm__desc">{state.description}</div>}
          <div className="k-confirm__actions">
            <Button variant="ghost" onClick={cancel}>
              {state.cancelLabel ?? "キャンセル"}
            </Button>
            <Button variant={state.danger ? "danger-solid" : "primary"} onClick={() => close(true)} data-autofocus>
              {state.confirmLabel ?? "OK"}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
  return [element, ask];
}
