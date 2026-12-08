import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

export default function MathEquationRenderer({ latex, inline = false }: { latex: string; inline?: boolean }) {
  const rendered = useMemo(() => {
    if (!latex.trim()) return null;
    try {
      return katex.renderToString(latex, {
        displayMode: !inline,
        throwOnError: true,
        trust: false,
        maxExpand: 200,
        maxSize: 8,
        output: "htmlAndMathml",
      });
    } catch {
      return null;
    }
  }, [latex, inline]);
  if (!rendered) return latex.trim() ? <code className="equation-source">{latex}</code> : null;
  const Tag = inline ? "span" : "div";
  return <Tag className={inline ? "math-equation-inline" : "math-equation"} dangerouslySetInnerHTML={{ __html: rendered }} />;
}
