import { canonicalElement, elementDisplayName } from "./elementalLaws";
import type { RecognitionResult } from "./recognition";

export type SigilTier = "Fundamental" | "Great";

export function classifySavedSigil(recognition: RecognitionResult, needsReview = false) {
  const elements = recognition.matches.filter(match => match.rune.category === "Element");
  if (needsReview || elements.length !== 1 || recognition.unrecognizedStrokeIndices.length ||
      recognition.ambiguousRunes?.length) return undefined;
  const rune = elements[0].rune;
  const element = canonicalElement(rune);
  const primordial = ["vitality", "space", "time"].includes(element);
  const tier: SigilTier = primordial || rune.tier === "Great" ? "Great" : "Fundamental";
  return {
    tier,
    element,
    label: `${elementDisplayName(element)}${primordial || rune.greatClass === "Primordial" ? " · Primordial" : ""}`,
  };
}
