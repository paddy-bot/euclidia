import { lazy, Suspense } from "react";

const MathEquationRenderer = lazy(() => import("./MathEquationRenderer"));

export default function MathEquation({ latex, inline = false }: { latex: string; inline?: boolean }) {
  if (!latex.trim()) return null;
  return <Suspense fallback={<code className="equation-source">{latex}</code>}>
    <MathEquationRenderer latex={latex} inline={inline} />
  </Suspense>;
}
