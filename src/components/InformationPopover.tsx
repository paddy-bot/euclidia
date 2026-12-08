import { useEffect, useId, useRef, type ReactNode } from "react";

export default function InformationPopover({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger || !popover) return;

    const positionPopover = () => {
      if (!popover.matches(":popover-open")) return;
      if (!trigger.getClientRects().length) {
        popover.hidePopover();
        return;
      }

      const gap = 6;
      const margin = 8;
      const anchor = trigger.getBoundingClientRect();
      const { width, height } = popover.getBoundingClientRect();
      const viewport = document.documentElement;
      const spaceBelow = viewport.clientHeight - anchor.bottom - gap - margin;
      const spaceAbove = anchor.top - gap - margin;
      const top = height > spaceBelow && spaceAbove > spaceBelow
        ? anchor.top - height - gap
        : anchor.bottom + gap;
      popover.style.left = `${Math.max(margin, Math.min(anchor.left, viewport.clientWidth - width - margin))}px`;
      popover.style.top = `${Math.max(margin, Math.min(top, viewport.clientHeight - height - margin))}px`;
    };

    popover.addEventListener("toggle", positionPopover);
    window.addEventListener("scroll", positionPopover, true);
    window.addEventListener("resize", positionPopover);
    return () => {
      popover.removeEventListener("toggle", positionPopover);
      window.removeEventListener("scroll", positionPopover, true);
      window.removeEventListener("resize", positionPopover);
    };
  }, []);

  return <>
    <button ref={triggerRef} type="button" className="information-icon" popoverTarget={id} aria-label={label} title={label}>i</button>
    <div ref={popoverRef} id={id} popover="auto" className="information-popover" role="region" aria-label={label}>
      {children}
    </div>
  </>;
}
