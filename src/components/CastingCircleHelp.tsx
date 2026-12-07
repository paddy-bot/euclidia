import { useRef, useState } from "react";
import CastingCircleGuide from "./CastingCircleGuide";

const guides = {
  circle: { title: "Anatomy of a Casting Circle" },
  sigil: {
    title: "Draw and record a sigil",
    steps: [
      "In Draw mode, select two grid points to make a stroke. Draw an elemental rune inside the inner circle and modifiers in the outer ring.",
      "Check Recognized Runes in Sigil Analysis as you draw. Shift-click a shape to select it, then click a valid spot to move it.",
      "In Lab Notes, name the drawing and add any observations. Save Sigil keeps the whole drawing. To record just a rune, draw it by itself and choose Record Rune if your GM has enabled personal runes.",
    ],
  },
  grimoire: {
    title: "Use your Grimoire",
    steps: [
      "Runes & Sigils holds the drawings you record from the Lab. Saved sigils are available when you assemble spells in Spell Creation.",
      "To prepare a spell, assemble its casting circle in the Lab and choose Save to Grimoire. A recognized spell uses its registered name.",
      "Select a prepared spell in the index to see its circle and notes. Cast consumes one prepared copy. If your GM allows duplication, use the quantity controls to add or remove copies.",
      "Import and export share spell drawings and descriptions. Imported spells appear under Spell References, where you can open them in the Lab.",
    ],
  },
} as const;

export default function CastingCircleHelp({ topic = "circle" }: { topic?: keyof typeof guides }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const guide = guides[topic];

  return <>
    <button type="button" className="casting-help-button" aria-label={topic === "circle" ? "Casting circle guide" : guide.title} aria-haspopup="dialog"
      onClick={() => { dialog.current?.showModal(); setOpen(true); }}>?</button>
    <dialog ref={dialog} className={`witch-confirm casting-help-dialog${topic === "circle" ? "" : " short-help-dialog"}`}
      aria-label={guide.title} onClose={() => setOpen(false)}>
      <button type="button" className="casting-help-close" aria-label="Close guide"
        onClick={() => dialog.current?.close()}>&times;</button>
      {open && ("steps" in guide ? <section className="short-help-content">
        <h2>{guide.title}</h2>
        <ol>{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>
        {topic === "grimoire" && <details className="grimoire-circle-reference">
          <summary>Casting circle diagram</summary>
          <CastingCircleGuide />
        </details>}
      </section> : <CastingCircleGuide />)}
    </dialog>
  </>;
}
