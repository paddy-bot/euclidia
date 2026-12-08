import type { ElementConstants } from "../engine/elementalLaws";
import type { Rune } from "../engine/runes";
import { useRef, useState } from "react";
import { ElementScaleGuide } from "./CalculationTables";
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
      "A cast spends ink and consumes one prepared spell. Practice and preparation are free. Refill ink when your GM calls for it.",
      "Lasting spells you cast appear under Active Spells. Add effects from other casters there and end each effect when it expires.",
      "Use Inventory and Character Notes to keep your own records. Recent Casts shows your last spells and their ink costs.",
    ],
  },
} as const;

export default function CastingCircleHelp({ topic = "circle", runes = [], elementConstants }: { topic?: keyof typeof guides; runes?: readonly Rune[]; elementConstants?: ElementConstants }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState<"circle" | "interactions" | "scales" | "symmetry">("circle");
  const guide = guides[topic];
  const hasPages = topic === "spell" || topic === "sigil";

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
          <button type="button" aria-pressed={page === "circle"} onClick={() => setPage("circle")}>{topic === "sigil" ? "Drawing Sigils" : "Casting Circle"}</button>
          {topic === "spell" && <button type="button" aria-pressed={page === "interactions"} onClick={() => setPage("interactions")}>Interactions</button>}
          {topic === "sigil" && <button type="button" aria-pressed={page === "scales"} onClick={() => setPage("scales")}>Element Scales</button>}
          {topic === "sigil" && <button type="button" aria-pressed={page === "symmetry"} onClick={() => setPage("symmetry")}>Ink Calculations</button>}
        </nav>
        {page === "circle" ? (topic === "sigil" ? <section className="short-help-content">
          <h2>{guides.sigil.title}</h2>
          <ol>{guides.sigil.steps.map(step => <li key={step}>{step}</li>)}</ol>
        </section> : <CastingCircleGuide />) : page === "interactions" ? <SpellInteractionGuide />
          : page === "symmetry" ? <section className="short-help-content">
            <h2>Ink Calculations</h2>
            <p>For each recognized modifier stroke segment <var>i</var>, <var>w</var><sub>i</sub> is its ink cost and <var>r</var><sub>i</sub> is its midpoint measured from the sigil’s center. The product <var>w</var><sub>i</sub><var>r</var><sub>i</sub> is the segment’s weighted contribution to the sigil’s balance.</p>
            <p><strong>Balance</strong> = 1 − ‖Σ <var>w</var><sub>i</sub><var>r</var><sub>i</sub>‖ / Σ <var>w</var><sub>i</sub>‖<var>r</var><sub>i</sub>‖</p>
            <p><strong>Overlap</strong> = max(matching ink after rotation or reflection) / total modifier ink</p>
            <p><strong>Symmetry Score</strong> = 0.75 × Balance + 0.25 × Overlap</p>
            <p>The score ranges from 0 to 1. With no recognized modifier ink, the score is 0.</p>
            <p><strong>Total Ink</strong> = (1 − ink discount) × (9 + 18 + Brush Strokes)</p>
            <details>
              <summary>Ink discounts by score</summary>
              <table className="calculation-table">
                <thead><tr><th scope="col">Score</th><th scope="col">Discount</th></tr></thead>
                <tbody>{[0, 0, 0, 0, 2, 5, 8, 11, 14, 17, 20].map((discount, index) =>
                  <tr key={index}><td>{(index / 10).toFixed(2)}</td><td>{discount}%</td></tr>
                )}</tbody>
              </table>
              <p>The full 20% discount requires both Balance and Overlap to reach 95%.</p>
            </details>
          </section> : <ElementScaleGuide runes={runes} elementConstants={elementConstants} />}
      </> : <CastingCircleGuide />)}
    </dialog>
  </>;
}
