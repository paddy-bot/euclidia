# Euclidia — Magical Laws

Revision 3 • Records Phase 0 approval and the clarified cancellation, concentration, saturation, and Ward review scope.

**Authority:** Confirmed rules below supersede contradictory historical documentation. Proposed rules are explicitly marked and require approval before implementation. This is a mathematical specification, not permission to change saved geometry or invent new interactions.

## 1. Vocabulary and notation

A rune is an individual symbol; a sigil contains an elemental rune and modifiers; an inscription combines sigils and connections. Rune classification describes mathematical behavior, independently of knowledge tier.

| Symbol | Meaning |
|---|---|
| α | Amplify count |
| β | Attenuate count |
| γ | Condense count |
| δ | Disperse count |
| ε | Signed energy |
| σ | Net spread |
| ι | Signed intensity |
| κ | Creation coefficient (units per net modifier) |
| μ | Signed generated quantity |
| ρ | Concentration (quantity per hex) |
| η | Hex layers including center |
| χ₀ | Unrestricted hex budget |
| χθ | Actual affected hex count |
| θ | Aperture in degrees |
| ζ | Aperture concentration coefficient |
| Π | Mechanical Power |
| ν | Intrinsic rune energy |
| φ | Affinity multiplier |
| ω | Geometric equilibrium |
| λ | Displacement distance |
| τ | Duration |

## 2. Rune families and knowledge tiers

| Family | Fundamental elements | Output |
|---|---|---|
| Power | Heat, Force, Psychic | Signed intensity; descriptor-dependent offensive Power |
| Creation | Water, Matter, Air | Signed quantity and concentration; no standalone damage |
| Influence | Light, Void, Vitality | Element-specific effects; may yield restorative or necrotic Power |
| Protection | Ward | Defensive Power and interception geometry |

Keep Element/Modifier as the geometric recognition category. Mathematical families are independent of the two knowledge tiers, Fundamental and Great. Existing runes default to Fundamental. Fundamental Power Runes have zero intrinsic energy. Great Runes reuse elemental identities, evaluation and descriptor functions and may carry configurable intrinsic energy ν. Great Rune geometry and permanent energy values require approval. Heat remains a single signed element.

## 3. First and second laws — energy and spread

$$\varepsilon=\nu+\alpha-\beta$$

$$\sigma=\delta-\gamma$$

Counts are nonnegative integers and must fit the actual inscription geometry. Six recognized instances of each modifier type is the safe limit per sigil. Six Amplify and six Condense together are valid. Nine Amplify are oversaturated. Calculate each type’s excess as `max(0, recognized count − 6)` and sum the excesses per sigil. Report within limit, saturated at the safe limit, or oversaturated independently of recognition errors. The Lab flags oversaturation for review while retaining the observed counts and saved drawings. The current diagnostic is advisory. Mishap consequences remain open. Preserve signed values; negative Heat produces cooling. Negative creation removes material. Do not silently clamp signed values globally. Whether negative Force and Ward have a meaningful manifestation remains open; preserve existing behavior until reviewed. Existing affinity behavior applies after base Energy except for Vitality. Family-wide affinity changes remain pending. Equilibrium currently discounts ink; do not reintroduce an energy multiplier without approval.

## 4. Third law — intensity

$$\iota=\begin{cases}-\varepsilon\sigma & \sigma<0\\\varepsilon & \sigma=0\\\varepsilon/\sigma & \sigma>0\end{cases}$$

This is a magical scaling law, not literal energy per hex. In particular −1, 0 and +1 spread have identical intensity. No subtraction of one after division. Preserve precision until display or approved gameplay rounding.

| α | β | γ | δ | ε | σ | ι |
|---:|---:|---:|---:|---:|---:|---:|
| 6 | 0 | 6 | 0 | 6 | −6 | 36 |
| 6 | 0 | 5 | 0 | 6 | −5 | 30 |
| 6 | 0 | 0 | 6 | 6 | 6 | 1 |
| 6 | 0 | 0 | 3 | 6 | 3 | 2 |
| 5 | 0 | 3 | 0 | 5 | −3 | 15 |
| 0 | 6 | 3 | 0 | −6 | −3 | −18 |
| 0 | 0 | 0 | 0 | 0 | 0 | 0 |

These are pure function tests, not assertions that every count fits a drawable sigil.

## 5. Fourth and fifth laws — creation and concentration

A completely unmodified Fundamental Creation Rune generates one unit. Other Creation uses signed linear scaling:

$$\mu=\kappa\varepsilon$$

With κ=3, one, two, and six Amplify generate 3, 6, and 18 units. One or two Attenuate remove 3 or 6 units. κ is configurable from 0 to 5 and defaults to 3 for Creation. The unmodified unit is a separate case. Equal nonzero Amplify and Attenuate produce zero units when they cancel. For example, two Amplify and two Attenuate on Fundamental Water generate zero gallons. A sigil carrying only spread or displacement modifiers is also distinct from a completely unmodified rune.

Water: gallons. Matter: pounds (mass, not density). Air: cubic feet at a reference condition (not pressure). Pressure and physical density need additional volume/temperature assumptions; do not invent these. Existing Matter impact-density law requires separate review.

$$\rho=\mu/\chi_\theta$$

This concentration law conserves quantity across actual affected cells. For point/touch effects use an effective denominator of one if approved; subhex condensation needs a separate physical-volume model, not division by zero. Do not multiply total quantity by the aperture coefficient. Creation descriptors state quantity created/removed; interactions may transform the material.

## 6. Sixth law — hex geometry

$$\chi_0=3\eta(\eta-1)+1,\quad \eta\ge1$$

Layers 1–9: 1, 7, 19, 37, 61, 91, 127, 169, 217 cells. Axial distance max(|q|,|r|,|q+r|). For Power, positive spread σ gives η=σ; for Creation, η=σ+1 when positive. Zero/negative layers retain point/touch semantics; do not treat as a negative hex count. Existing Ward uses the Creation-style footprint offset; retain pending review. Hex count is not a radius in feet. Preserve the current five-foot displacement per modifier and display scaling unless explicitly changed.

## 7. Seventh law — aperture conservation

Default (confirmed): conserve area. Select exactly χ₀ unique cells inside the aperture, nearest axial rings first, with deterministic tie breaking; narrow cones extend farther. Full aperture reproduces the complete centered hexagon. Existing zero-degree behavior is special (point/localized; current selector uses full coverage for a nonzero budget); preserve and document until explicitly resolved.

New option (approved concept; proposed name Constrain, Great modifier): conserve radius. Select only cells within the original radius η−1 and within the aperture. Actual count χθ may be smaller. Include center under the existing convention; define boundary ties consistently. No infinite search, duplicates, or division by zero. Use the same selected cells for preview and mechanics.

$$\zeta=\chi_0/\chi_\theta,\qquad \iota_\theta=\zeta\iota$$

For area conservation ζ=1. For radius conservation apply the coefficient before descriptor lookup and Power evaluation, not afterward. Example: budget 19, actual count 5, original intensity 6 → ζ=3.8 and adjusted intensity 22.8. This example assumes five selected cells; it does not prescribe a particular angle's cell count. Full aperture gives ζ=1 in both modes. Point effects use ζ=1. Creation uses actual cell count for concentration, not a second multiplier. Review Ward separately before changing its combat behavior. Influence scope remains pending. Mixed conservation modes within a pooled group need an explicit policy.

## 8. Eighth law — descriptors and Power

$$\Pi=f_e(\iota_\theta)$$

Use the same real-valued threshold inputs for descriptors and combat. Heat is signed. Power is zero below magnitude 5, equals magnitude from 5 up to 30, and doubles at an adjusted intensity of 30 or greater or −30 or less. Intense Fire begins at 30 and Frigid begins at −30. Preserve the remaining descriptor boundaries. Force primarily imparts motion to manifestations or existing objects. Preserve useful linked effects and keep standalone Force non-damaging. Psychic keeps its current direct threshold |ι|≥5. Creation alone has no damage.

Influence: Light illumination/darkness; Void spatial relationships; Vitality biological effects. Existing Vitality uses signed energy for healing/necrotic damage. Proposed Vitality manifestation bands 1–6 stimulation/suppression, 7–12 restoration/withering, 13–23 regeneration/necrosis, ≥24 genesis/extinction; Void same provisional magnitude bands expansion/contraction, distension/compression, isolation/convergence, severance/unification. These are proposals, not automatic creation, killing, teleportation or planar travel. Advanced modifiers and suitable vessels may be required.

Protection: Review Ward separately before changing its combat behavior. Concentrating defense in a particular direction should increase defensive intensity. An aperture coefficient and a directional adjustment may coexist only if they measure distinct properties. Preserve mental protection from Psychic links and condensed, undisplaced zero-aperture self wards.

## Law of Geometric Equilibrium

Geometric equilibrium, ω, is the normalized ink-weighted score from 0 to 1. The existing sigil algorithm combines 75% balance and 25% symmetry from recognized modifier ink. The moving dot shows the modifier ink's weighted midpoint. The central tolerance circle is an intentional drawing guide.

At ω ≥ 0.95 a valid inscription qualifies for the existing ink discount. The current implementation also grants smaller discounts below that score. Its maximum 20% discount is available only when balance and symmetry each reach 0.95 and the existing rounding reaches the maximum. The normalized score and the legacy ink calculation are distinct. Preserve the existing discount curve, component checks, numerical tolerance, and visual indicator. A single exclusive cutoff on ω would change the current behavior and requires a separate decision.

Apply the discount once to each qualifying sigil's ink subtotal. The enclosing spell circle, lens, and connection costs use their existing rules. Equilibrium affects ink efficiency. Manifestation Energy, Intensity, and Power are independent of it.

Equilibrium and runic saturation are independent. A geometrically balanced inscription can be oversaturated. Asymmetry and failure to reach equilibrium do not imply structural instability or trigger a magical mishap.

## 9. Synthesis, stages and resolution

Undirected synthesis combines compatible effects; directed links transform receiving effects in stages. Resolve each stage from a snapshot of the previous stage, not iteration order. Do not count the same contribution twice or apply a coefficient twice. Independent groups remain independent. Existing Creation pools retain their shared coefficient and footprint policy. Bare Fundamental contributors add their one-unit output separately. Summing individually generated quantities, footprint union, Power pooling, overlapping cells, cancellation, stage propagation, and direction-specific interactions need a separate review. Preserve existing registered geometry and names. Spell names are metadata, never mechanical triggers. Existing thermal ratios, Matter impact multiplier, Air speed/condition rules, optical special cases and vegetation recipe are candidates for audit, not blanket deletion.

## 10. Canonical pipeline and invariants

Recognition → structural diagnostics → normalized rune metadata and counts → signed energy/spread → base intensity or quantity → geometry and aperture → adjusted intensity/concentration → descriptor and mechanical outputs → staged interaction resolution → final manifestation and combat. Ink and equilibrium remain separate resource calculations. Recompute affected derived values after each approved interaction. UI, guide, previews, casting and combat read shared results rather than duplicating equations. Preserve saved rune IDs, geometry, links, stages, prepared snapshots and library compatibility. No new random mishap laws. Valid unregistered/asymmetric inscriptions are not inherently unstable.

## 11. Verification and open decisions

Test all examples above, signed zero, cancellation, fractional thresholds, κ endpoints, all layer counts, aperture 360 equivalence, unique deterministic cells, zero aperture, point effects, no NaN/infinity, quantity conservation, no standalone Creation damage, independent groups, and consistency between guide/preview/combat. Test saved/imported inscriptions and role limits. Player 5 sigils/3 stages; intended GM 7 sigils/5 stages, but source currently allows 7 stages: confirm before migration. Existing prepared ink timing also differs from earlier design; do not change in this math refactor.

Open decisions include the Ward combat review, Great Rune geometry and configured defaults, affinity scope, point and subhex concentration, zero aperture, radius-modifier name and geometry, mixed aperture modes, proposed Influence bands, pooled and staged interactions, gameplay rounding, and Power per target versus a shared budget.
