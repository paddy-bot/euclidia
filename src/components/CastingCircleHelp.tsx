import { useRef, useState } from "react";
import CastingCircleGuide from "./CastingCircleGuide";
import SpellInteractionGuide from "./SpellInteractionGuide";

const guides = {
  circle: { title: "Anatomy of a Casting Circle" },
  spell: { title: "Spell Creation help" },
  sigil: {
    title: "Draw and record a sigil",
    steps: [
      "In Draw mode, select two grid points to make a stroke. Draw an elemental rune inside the inner circle and modifiers that fit on the two surrounding grid rings.",
      "Check Recognized Runes in Sigil Analysis as you draw. Shift-click a shape to select it, then click a valid spot to move it.",
      "Name your drawing and choose Save Sigil to keep it. If Lab Notes are available, you can add observations there.",
    ],
  },
  grimoire: {
    title: "Use your Grimoire",
    steps: [
      "Runes & Sigils holds the drawings you record from the Lab. Saved sigils are available when you assemble spells in Spell Creation.",
      "To prepare a spell, assemble its casting circle in the Lab, then choose Prepare Inscription and review it before confirming. A recognized spell uses its registered name.",
      "Select a prepared spell in the index to see its circle and notes. Cast consumes one prepared copy. If your GM allows duplication, use the quantity controls to add or remove copies.",
      "Import and export share spell drawings and descriptions. Imported spells appear under Spell References, where you can open them in the Lab.",
    ],
  },
  character: {
    title: "Track your character",
    steps: [
      "Enter your starting Health and use Take Damage or Heal when your GM resolves an effect.",
      "A cast uses the selected inscription material. A prepared cast consumes one copy, and a GM-issued copy is exempt from material costs. Practice and preparation are free.",
      "Casting and lasting manifestations appear in Active Magic. Use the local testing clock to advance countdowns and Manual Spell Notes to record other effects.",
      "Use Inventory and Character Notes to keep your own records. Recent Casts shows your last spells and their ink costs.",
    ],
  },
} as const;

export default function CastingCircleHelp({ topic = "circle" }: { topic?: keyof typeof guides }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<"circle" | "interactions">("circle");
  const guide = guides[topic];
  const hasPages = topic === "spell";

  return <>
    <button type="button" className="casting-help-button" aria-label={topic === "circle" ? "Casting circle guide" : guide.title} aria-haspopup="dialog"
      onClick={() => { setPage("circle"); dialog.current?.showModal(); setOpen(true); }}>?</button>
    <dialog ref={dialog} className={`witch-confirm casting-help-dialog${topic === "circle" || hasPages ? "" : " short-help-dialog"}`}
      aria-label={guide.title} onClose={() => setOpen(false)}>
      <button type="button" className="casting-help-close" aria-label="Close guide"
        onClick={() => dialog.current?.close()}>&times;</button>
      {open && (!hasPages && "steps" in guide ? <section className="short-help-content">
        <h2>{guide.title}</h2>
        <ol>{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>
        {topic === "grimoire" && <details className="grimoire-circle-reference">
          <summary>Casting circle diagram</summary>
          <CastingCircleGuide />
        </details>}
      </section> : hasPages ? <>
        <nav className="spell-help-pages" aria-label="Help pages">
          <button type="button" aria-pressed={page === "circle"} onClick={() => setPage("circle")}>Casting Circle</button>
          {topic === "spell" && <button type="button" aria-pressed={page === "interactions"} onClick={() => setPage("interactions")}>Interactions</button>}
        </nav>
        {page === "circle" ? <CastingCircleGuide /> : <SpellInteractionGuide />}
      </> : <CastingCircleGuide />)}
    </dialog>
  </>;
}
