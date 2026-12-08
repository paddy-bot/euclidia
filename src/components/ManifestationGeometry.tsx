import { useId, useState, type ReactNode } from "react";

export default function ManifestationGeometry({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  return <figure className="manifestation-figure">
    <div className={`manifestation-viewport${compact ? " manifestation-viewport-compact" : ""}`} data-modal-open={expanded}>
      {!expanded && children}
      <button className="manifestation-expand" type="button" title="Expand diagram"
        aria-label="Expand diagram" aria-haspopup="dialog" onClick={() => setExpanded(true)}>⤢</button>
    </div>
    {expanded && <dialog id={id} className="manifestation-dialog" aria-label="Enlarged manifestation diagram"
      ref={dialog => { if (dialog && !dialog.open) dialog.showModal(); }}
      onClose={() => setExpanded(false)} onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <div className="manifestation-dialog-content">
        <button type="button" title="Close diagram" aria-label="Close diagram"
          onClick={event => event.currentTarget.closest("dialog")?.close()}>×</button>
        {children}
      </div>
    </dialog>}
  </figure>;
}
