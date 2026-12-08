import { useContext, useId, useState, type ReactNode } from "react";
import type { Calculation } from "../engine/calculationBreakdown";
import InformationPopover from "./InformationPopover";
import { notationFor, magicalNotation } from "./magicalNotation";
import { NotationNavigation } from "./NotationNavigation";

export function NotationList({ notation }: { notation: typeof magicalNotation }) {
  return <dl className="notation-list">{notation.map(({ symbol, meaning }) =>
    <div key={symbol}><dt>{symbol}</dt><dd>{meaning}</dd></div>)}</dl>;
}

export default function MathematicalAnalysis({ entries, children }: { entries: readonly Calculation[]; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const navigation = useContext(NotationNavigation);
  const notation = notationFor(entries);
  return <section className="mathematical-analysis">
    <div className="mathematical-analysis-heading">
      <h3><button type="button" className="analysis-toggle" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(value => !value)}>Mathematical Analysis</button></h3>
      {notation.length > 0 && <InformationPopover label="Symbols in this calculation">
        <strong>Symbols in this calculation</strong>
        <NotationList notation={notation} />
        {navigation && <button type="button" className="reference-link" onClick={navigation.open}>Full notation in Theory</button>}
      </InformationPopover>}
    </div>
    <div id={id} hidden={!expanded}>{expanded && children}</div>
  </section>;
}
