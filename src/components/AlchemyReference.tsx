import { useContext, useEffect, useRef, useState } from "react";
import type { TheoryTrace } from "../engine/calculationBreakdown";
import type { GameSettings } from "../settings/game";
import { loadRunes } from "../engine/runes";
import { ElementScaleGuide, ReferenceTables } from "./CalculationTables";
import { NotationList } from "./MathematicalAnalysis";
import { NotationNavigation } from "./NotationNavigation";
import { magicalNotation } from "./magicalNotation";
import CalculationPresentation from "./CalculationPresentation";
import MathEquation from "./MathEquation";

const laws = [
  ["Law of Energy", String.raw`\varepsilon=\nu+\alpha-\beta`, "Rune modifiers change signed Energy. Great Runes can carry intrinsic Energy."],
  ["Law of Spread", String.raw`\sigma=\delta-\gamma`, "Disperse increases Spread. Condense decreases Spread."],
  ["Law of Intensity", undefined, "Multiply Energy by absolute Spread when condensed. Divide by Spread when dispersed. With zero Spread, intensity equals Energy."],
  ["Life and biological influence", String.raw`\Pi=\kappa_L|\iota_\theta|`, "Life starts at intrinsic Energy 3. Positive adjusted Intensity gives Restorative Power, negative gives Offensive Power, and zero gives no influence. Continuous potential Power is the per-round Power multiplied by the number of completed rounds in the duration."],
  ["Space and spatial distance", String.raw`\Delta d=\kappa_s\operatorname{sgn}(\iota_{\mathrm{effective}})(2^{\lambda_s|\iota_{\mathrm{effective}}|}-1)`, "Space defaults to intrinsic Energy −3, scale 15 ft, and growth one third. Contraction stops at zero distance. Synthesis pools Intensity before applying the law once."],
  ["Time and temporal rate", String.raw`\tau=2^{\lambda_t\iota_{\mathrm{effective}}},\qquad t_{\mathrm{experienced}}=t_{\mathrm{external}}\tau`, "Time defaults to intrinsic Energy 3 and growth one third. The Temporal Lens uses external duration. Continuous Time reapplies the rate without compounding it."],
  ["Inscription material affinity", String.raw`\iota_{\mathrm{effective}}=\mu\iota`, "Apply the material coefficient to each resolved signed Intensity, after pooling compatible Synthesis. Application inherits the source output. Water, Matter, and Air creation quantities still follow Energy."],
  ["Material efficiency", String.raw`C_{\mathrm{material}}=\mu_{\mathrm{cost}} C_{\mathrm{base}}`, "The multiplier applies to the full inscription and Temporal Lens cost once."],
  ["Law of Stability", String.raw`\xi=\sum_t\max(0,n_t-6)`, "Runic, Circular, and Greater Saturation affect inscription stability. The Lab allows unstable experiments and research. Casting beyond stable capacity requires GM adjudication."],
] as const;

const principles = [
  ["Conservation", "Channeling preserves the affected cell count. Focusing preserves natural radius. Material quantity and mass survive either change in coverage."],
  ["Independence", "Undefined transformations leave effects independent."],
  ["Composition", "Compatible synthesis combines signed intensity or quantity. Applications share the source's available allocation."],
  ["Manifestation Inheritance", "Established transformations pass specific properties forward. A receiving Ward keeps its own coverage."],
  ["Geometric Equilibrium", "Ink-weighted balance and symmetry determine the sigil's ink discount."],
] as const;

const derived = [
  ["Creation and material", String.raw`\mu=\kappa(\alpha-\beta)\quad \rho=\frac{\mu}{\chi_\theta}`, "A bare Fundamental Creation rune produces one unit. Matter identity follows Spread. Nonzero Matter at nonpositive Spread occupies one natural hex. Positive Spread follows the general spatial law."],
  ["Aperture", String.raw`\zeta=\frac{\chi_0}{\chi_\theta}`, "Channeling preserves the cell budget. Focusing narrows coverage within the unrestricted footprint. For Applications, the final recipient supplies this multiplier once."],
  ["Synthesis", String.raw`\iota_{\text{combined}}=\sum_j\iota_j`, "Compatible Power effects combine signed intensity before Power is evaluated. Compatible Creation effects combine signed quantities."],
  ["Application and inheritance", String.raw`\Pi_j=\frac{\Pi}{\upsilon}`, "A source shares its budget among outgoing applications across stages. Subsequent transformations retain prior properties unless explicitly changed."],
  ["Matter Synthesis", String.raw`\mu_{\mathrm{total}}=\sum_j\mu_j,\quad\chi_{\mathrm{total}}=\sum_j\chi_j`, "Compatible sigils preserve their shared material and Spread while combining quantity and coverage."],
  ["Force and Matter impact", String.raw`W_{\max}=\kappa_F|\iota_F|,\quad\Pi=|\iota_F|`, "Use available or allocated adjusted intensity for movable weight. Matter impact uses the allocated intensity."],
  ["Casting ink", String.raw`C_T=\kappa_T[\log_{10}(1+N)]^2,\quad C_{\mathrm{final}}=\frac{C_{\mathrm{inscription}}+C_T}{D}`, "N is duration in six-second rounds. Both sustained modes pay at casting."],
  ["Thermodynamics", String.raw`q=\frac{\iota_{\text{allocated}}}{|\mu|}`, "Thermal influence accumulates. Water can be a mixture of ice, liquid water, and steam. The model uses magical quantity units rather than physical specific heat."],
  ["Air", undefined, "Force directs airflow without a travel estimate."],
  ["Ward Focusing", String.raw`\Pi=\Pi_0\frac{L_0}{L_f}`, "Protecting one of six sides on a Personal Ward gives six times the original defense. Mental Wards have no physical boundary."],
  ["Ward Channeling", String.raw`A=L_0H_0,\quad H=H_0\frac{\theta}{30^\circ},\quad L=\frac{A}{H},\quad\Pi=\Pi_0`, "A straight barrier trades horizontal length for height. The natural boundary provides L₀ in feet and H₀ is 5 feet. Surface area and Defensive Power stay constant."],
] as const;

export default function AlchemyReference({ settings, trace }: { settings: GameSettings; trace?: TheoryTrace }) {
  const reference = useRef<HTMLDetailsElement>(null);
  const notationRequested = useContext(NotationNavigation)?.requested;
  const [runes] = useState(loadRunes);
  const [selection, setSelection] = useState({ topic: "notation", request: notationRequested });
  useEffect(() => {
    if (notationRequested && reference.current) {
      reference.current.open = true;
      reference.current.querySelector("summary")?.focus();
      reference.current.scrollIntoView({ block: "nearest" });
    }
  }, [notationRequested]);
  const sections = trace?.sections.filter(section => section.entries.length > 0) ?? [];
  const selectedTopic = selection.request === notationRequested ? selection.topic : "notation";

  return <section className="alchemy-reference">
    <h2>Mathematical Analysis</h2>
    {sections.length > 0 ? <section className="theory-current">
      <h3>{trace?.title}</h3>
      {sections.map((section, index) => <section key={index}>
        {sections.length > 1 && <h4>{section.title}</h4>}
        <CalculationPresentation entries={section.entries} />
      </section>)}
    </section> : <p>Draw a recognized sigil or assemble a spell in the Lab to see its derivation here.</p>}
    <details className="calculation-section" ref={reference}>
      <summary>Mathematical Reference</summary>
      <label>Topic <select value={selectedTopic} onChange={event => setSelection({ topic: event.target.value, request: notationRequested })}>
        <option value="notation">Mathematical notation</option>
        <option value="laws">Laws and principles</option>
        <option value="derived">Elemental relationships</option>
        <option value="scales">Fundamental rune scales</option>
        <option value="tables">Classification and thresholds</option>
      </select></label>
      {selectedTopic === "notation" && <NotationList notation={magicalNotation} />}
      {selectedTopic === "laws" && <>
        {laws.map(([title, equation, explanation]) => <section key={title}>
          <h4>{title}</h4>{equation && <MathEquation latex={equation} />}<p>{explanation}</p>
        </section>)}
        <dl>{principles.map(([term, explanation]) => <div key={term}><dt>{term}</dt><dd>{explanation}</dd></div>)}</dl>
      </>}
      {selectedTopic === "derived" && derived.map(([title, equation, explanation]) => <section key={title}>
        <h4>{title}</h4>{equation && <MathEquation latex={equation} />}<p>{explanation}</p>
      </section>)}
      {selectedTopic === "scales" && <ElementScaleGuide runes={runes} elementConstants={settings.elementConstants} />}
      {selectedTopic === "tables" && <ReferenceTables elementConstants={settings.elementConstants} />}
    </details>
  </section>;
}
