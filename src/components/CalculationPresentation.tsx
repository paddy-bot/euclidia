import { fmtInk } from "../engine/ink";
import { DIRECT_DAMAGE_THRESHOLD, INTENSE_THERMAL_THRESHOLD, fmt } from "../engine/elementalLaws";
import type { Calculation } from "../engine/calculationBreakdown";
import MathEquation from "./MathEquation";

const tex = String.raw;
const symbols = new Map(Object.entries({
  α: tex`\alpha`, β: tex`\beta`, γ: tex`\gamma`, δ: tex`\delta`,
  ν: tex`\nu`, ε: tex`\varepsilon`, σ: tex`\sigma`, ι: tex`\iota`,
  κ: tex`\kappa`, μ: tex`\mu`, ρ: tex`\rho`, η: tex`\eta`,
  χ: tex`\chi`, θ: tex`\theta`, ζ: tex`\zeta`, Π: tex`\Pi`,
  ω: tex`\omega`, ξ: tex`\xi`, φ: tex`\varphi`, λ: tex`\lambda`,
  χθ: tex`\chi_{\theta}`, ιθ: tex`\iota_{\theta}`, "χ₀": tex`\chi_0`,
  "×": tex`\times`, "−": "-", "°": tex`^{\circ}`, "⌈": tex`\lceil`, "⌉": tex`\rceil`,
  max: tex`\max`, round: tex`\operatorname{round}`,
}));
const knownEquations = new Map<string, string>([
  ["ξ = Σ max(0, count − 6)", tex`\xi = \sum_t \max(0, n_t - 6)`],
  ["ι = ε × |σ|", intensityLaw()],
  ["ι = ε ÷ σ", intensityLaw()],
  ["ι = ε", intensityLaw()],
  ["Π = |ιθ| at the damage threshold", tex`\Pi=\begin{cases}0 & |\iota_\theta| < ${DIRECT_DAMAGE_THRESHOLD} \\ |\iota_\theta| & |\iota_\theta| \ge ${DIRECT_DAMAGE_THRESHOLD}\end{cases}`],
  ["Π = thermal scale(ιθ)", tex`\Pi=\begin{cases}
    0 & |\iota_\theta| < ${DIRECT_DAMAGE_THRESHOLD} \\
    |\iota_\theta| & ${DIRECT_DAMAGE_THRESHOLD} \le |\iota_\theta| < ${INTENSE_THERMAL_THRESHOLD} \\
    2|\iota_\theta| & |\iota_\theta| \ge ${INTENSE_THERMAL_THRESHOLD}
  \end{cases}`],
  ["ζ = χ₀ ÷ χθ for a hex footprint", tex`\zeta = \frac{\chi_0}{\chi_\theta}\quad (\chi_\theta > 0)`],
  ["Directions = ⌈θ ÷ 60°⌉", tex`\text{Directions}=\left\lceil\frac{\theta}{60^\circ}\right\rceil`],
  ["Ink = equilibrium multiplier × subtotal", tex`\text{Ink}=\text{equilibrium multiplier}\times\text{subtotal}`],
]);

function intensityLaw() {
  return tex`\iota=\begin{cases}
    \varepsilon |\sigma| & \sigma < 0 \\
    \varepsilon & \sigma = 0 \\
    \dfrac{\varepsilon}{\sigma} & \sigma > 0
  \end{cases}`;
}

function textLatex(text: string) {
  const escapes: Record<string, string> = {
    "\\": tex`\textbackslash{}`, "{": tex`\{`, "}": tex`\}`, "%": tex`\%`,
    "&": tex`\&`, "_": tex`\_`, "$": tex`\$`, "#": tex`\#`,
    "^": tex`\textasciicircum{}`, "~": tex`\textasciitilde{}`,
  };
  return tex`\text{${text.replace(/[\\{}%&_$#^~]/g, character => escapes[character])}}`;
}

function tokens(content: string) {
  return content.replace(/χθ|ιθ|χ₀|[αβγδνεσικμρηχθζΠωξφλ×−°⌈⌉]|[A-Za-z][A-Za-z\s]*/g, token => {
    const trimmed = token.trim();
    return symbols.get(trimmed) ? `${symbols.get(trimmed)} ` : textLatex(token);
  }).replaceAll(",", "{,}");
}

function expressionLatex(expression: string) {
  const defined = knownEquations.get(expression);
  if (defined) return defined;
  if (!expression.includes(" ÷ ")) return tokens(expression);
  const separator = expression.indexOf("=");
  const left = separator >= 0 ? `${tokens(expression.slice(0, separator))}=` : "";
  const [numerator, denominator] = expression.slice(separator + 1).trim().split(" ÷ ");
  return tex`${left}\frac{${tokens(numerator)}}{${tokens(denominator)}}`;
}

function numberLatex(value: number) {
  const formatted = fmt(value);
  const exponential = formatted.match(/^(.+)e([+-]?\d+)$/);
  return exponential ? tex`${exponential[1]}\times10^{${Number(exponential[2])}}` : formatted.replaceAll(",", "{,}");
}

function unitLatex(unit: string) {
  return unit.split("³").map(segment => segment ? textLatex(segment) : "").join("^3");
}

function CalculationResult({ expression, substitution, result, unit, latex, substitutionLatex }: Omit<Calculation, "label">) {
  const proseSubstitution = /·|→/.test(substitution);
  const equation = latex ?? expressionLatex(expression);
  const substituted = substitutionLatex ?? (substitution && !proseSubstitution ? expressionLatex(substitution) : "");
  const boxed = typeof result === "number"
    ? tex`\boxed{\vphantom{0}${unit?.includes("ink") ? fmtInk(result).replaceAll(",", "{,}") : numberLatex(result)}${unit ? tex`\; ${unitLatex(unit)}` : ""}}`
    : "";
  const hasNumericSubstitution = substituted && !substitution.includes("=");
  const lines = [equation, substituted && (hasNumericSubstitution ? `= ${substituted}` : substituted),
    proseSubstitution ? "" : boxed && (hasNumericSubstitution ? `= ${boxed}` : boxed)].filter(Boolean);
  return <>
    <MathEquation latex={tex`\begin{aligned}&${lines.join(tex`\\ &`)}\end{aligned}`} />
    {proseSubstitution && <p>{substitution}</p>}
    {proseSubstitution && boxed && <MathEquation latex={boxed} />}
    {typeof result === "string" && <p className="calculation-string-result">{result}</p>}
  </>;
}

export default function CalculationPresentation({ entries }: { entries: readonly Calculation[] }) {
  if (!entries.length) return null;
  return <dl className="calculation-breakdown">
    {entries.map((row, index) => <div key={`${row.label}:${index}`} className="calculation-result">
      <dt>{row.label.replace(/^(First|Second|Third) Law · (Energy|Spread|Intensity)$/, "Law of $2")
        .replace(/^(Fourth|Fifth|Sixth|Seventh|Eighth) Law · /, "")}</dt>
      <dd><CalculationResult {...row} /></dd>
    </div>)}
  </dl>;
}
