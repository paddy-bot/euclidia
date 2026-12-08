# Euclidia — Magical Laws

Revision 4 • Euclidia 2.0 incorporates the approved Laws of Manifestation.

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
| ιθ | Aperture-adjusted intensity |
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
| q | Specific Thermal Influence |
| ω | Geometric equilibrium |
| ξ | Total excess modifier inscriptions per sigil |
| λ | Displacement distance |
| τ | Duration |

## 2. Rune families and knowledge tiers

| Family | Fundamental elements | Output |
|---|---|---|
| Power | Heat, Force | Signed intensity; descriptor-dependent offensive Power |
| Creation | Water, Matter, Air | Signed quantity and concentration; no standalone damage |
| Influence | Light, Psychic, Life, Space, Time | Light and Psychic classify signed intensity. Life retains its separate Power rules. |
| Protection | Ward | Defensive Power and interception geometry |

Keep Element/Modifier as the geometric recognition category. Mathematical families are independent of the two knowledge tiers, Fundamental and Great. Existing runes default to Fundamental. Registry entries can change tier and family without redrawing geometry. A canonical elemental identity supplies its established mathematical family. A custom elemental identity can carry a family for classification without defining new mechanics. Fundamental Power Runes have zero intrinsic energy. Great Runes reuse elemental identities, evaluation and descriptor functions and may carry configurable intrinsic energy ν. Great Rune geometry and permanent energy values require approval. Heat remains a single signed element.

## 3. First and second laws — energy and spread

$$\varepsilon=\nu+\alpha-\beta$$

$$\sigma=\delta-\gamma$$

Counts are nonnegative integers and must fit the actual inscription geometry. Six recognized instances of each modifier type is the safe limit per sigil. Six Amplify and six Condense together are valid. Nine Amplify are oversaturated. Calculate each type’s excess as `max(0, recognized count − 6)` and sum the excesses per sigil. Report within limit, saturated at the safe limit, or oversaturated independently of recognition errors. The Lab flags oversaturation for review while retaining the observed counts and saved drawings. The current diagnostic is advisory. Mishap consequences remain open. Existing affinity behavior applies after base Energy except for Life. Equilibrium discounts ink.

### Law of Signed Evaluation

Energy ?, Spread ?, Intensity ?, and creation quantity ? retain their signs throughout evaluation. Elemental interpretation determines the physical meaning of a signed result. Negative Heat cools and negative Creation removes material. Where no negative meaning is defined, including negative Force and Ward Energy, retain and display the signed result with an undefined interpretation. This state has no automatic mishap or mechanical effect. Legacy rune signedness flags are ignored on load and omitted when records are saved or exported.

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

$$\mu=\kappa(\nu+\alpha-\beta)$$

Fundamental Creation uses ? = 0. Great Creation uses its configured intrinsic Energy before affinity.

With κ=3, one, two, and six Amplify generate 3, 6, and 18 units. One or two Attenuate remove 3 or 6 units. κ is configurable from 0 to 5 and defaults to 3 for Creation. The unmodified unit is a separate case. Equal nonzero Amplify and Attenuate produce zero units when they cancel. For example, two Amplify and two Attenuate on Fundamental Water generate zero gallons. A sigil carrying only spread or displacement modifiers is also distinct from a completely unmodified rune.

Water is measured in gallons, Matter in pounds, and Air in cubic feet. Matter identity follows Net Spread. Air has intrinsic Energy 0 as Fundamental and 2 as Great. Bare Fundamental Air creates one cubic foot. Modified Air uses signed quantity μ = κε. Spread distributes or compresses Air without changing quantity. Force directs airflow. Reference density, pressure, and a propulsion distance model remain unresolved.

$$\rho=\mu/\chi_\theta$$

This concentration law conserves quantity across actual affected cells. For point/touch effects use an effective denominator of one if approved; subhex condensation needs a separate physical-volume model, not division by zero. Do not multiply total quantity by the aperture coefficient. Creation descriptors state quantity created/removed; interactions may transform the material.

## 6. Sixth law — hex geometry

$$\chi_0=3\eta(\eta-1)+1,\quad \eta\ge1$$

Layers 1–9 contain 1, 7, 19, 37, 61, 91, 127, 169, and 217 cells. Axial distance is max(|q|,|r|,|q+r|). For Power, positive Spread σ gives η = σ. Water and Air use η = σ + 1 when positive. Dispersed Light uses the origin hex plus σ rings, so Spread +3 covers 37 hexes for either sign. Matter uses its natural coverage and the smallest enclosing ring for radius conservation. Zero or negative layers use point or touch semantics. Physical Ward uses the exterior boundary of its natural footprint. Each displacement modifier contributes five feet.

## 7. Seventh law — aperture conservation

Clockwise aperture construction conserves area. This is the default for older inscriptions. Select exactly χ₀ unique cells inside the aperture, nearest axial rings first, with deterministic tie breaking. At 30°, select a single-hex-wide line along the forward axis, including the origin. Cone geometry starts at 60°. Area conservation extends a line or cone to use the hex budget.

Counterclockwise aperture construction conserves radius. Select cells within the unrestricted radius η−1 and the aperture. Actual count χθ may be smaller. Both modes use the same absolute angle in 30-degree steps, centered on the same forward direction. The inscription stores its mode explicitly. The aperture anchor remains available at 360°. A completed revolution is stored as 360° with its conservation mode, distinct from 0°. The aperture arc marks each completed 30° step with a chevron in the direction of inscription. The Manifestation readout displays the conservation mode. The bidirectional lens replaces the proposed Constrain modifier.

At 360° both modes select the unrestricted footprint and ζ = 1. At 0° both retain the current localized convention, which preserves coverage when the unrestricted budget is nonzero. Whether 0° should instead select a single cell remains open. Effects with zero hex budget remain point or touch effects, with ζ = 1.

$$\zeta=\chi_0/\chi_\theta,\qquad \iota_\theta=\zeta\iota$$

Clockwise Channeling uses area conservation, preserves the hex count, and can extend the footprint. Counterclockwise Focusing uses radius conservation and increases concentration where coverage shrinks. Point effects and unrestricted apertures use ζ = 1. For standalone effects, classify or calculate Power from adjusted intensity. For an Application, use the original allocated source intensity and apply the final recipient's concentration once to the resolved offensive contribution. Creation preserves signed quantity and material identity. For example, an Air recipient with 37 natural hexes, four focused hexes, and 9 base offensive Power resolves to 83.25 Power. Ward has separate rules for protected length and barrier surface area.

## 8. Eighth law — descriptors and Power

$$\Pi=f_e(\iota_\theta)$$

Use real-valued threshold inputs for descriptors and combat. Heat is signed. Power is zero below magnitude 5, equals magnitude from 5 up to 30, and doubles at an adjusted magnitude of 30 or greater. Intense Fire begins at 30 and Frigid begins at −30. Force imparts motion to manifestations or existing objects. Standalone Force and Creation have no offensive Power.

Light governs illumination and darkness. Life, Space, and Time are Primordial Great Runes. Intrinsic Energy is editable for every elemental rune. Fundamental defaults to 0, Enhanced Great to +2, and Primordial Great to +3, with Space defaulting to −3. Historical Void records retain their original identity.

### Space and spatial distance

Space belongs to Influence. Signed alteration is Δd = κₛ × sgn(ιθ) × (2^(λₛ × |ιθ|) − 1), with default scale 15 feet and growth coefficient one third. Positive alteration expands distance, negative alteration contracts it, and zero changes nothing. If an initial distance d is known, the result is max(0, d + Δd). Alteration capacity is distinct from casting range and independent of mass. Space has no inherent offensive Power, propulsion, or movable weight.

Positive Spread covers the origin hex and the indicated number of rings. Channeling redistributes coverage at the same strength. Focusing reduces coverage and uses the shared aperture multiplier once. A localized manifestation uses a multiplier of one. Compatible Space sigils add signed base Intensities before the assembled manifestation is focused. Opposite signs cancel proportionally. Independent manifestations stay separate, and undefined Applications leave their elements independent for GM interpretation.

Instantaneous Space alters the relationship momentarily. Persistent Space maintains one alteration for the duration. Continuous Space reapplies the alteration each completed round. Repeated effects on the same relationship can accumulate up to the per-round alteration times the number of rounds, with contraction limited by the available distance. Both sustained modes pay ink at casting.

### Life and biological influence

Life belongs to Influence and has intrinsic Energy ν = 3. Its Power is Π = κL × |ιθ|, using the configured Life coefficient and signed Intensity after aperture adjustment. Positive Intensity yields Restorative Power, negative Intensity yields Offensive Power, and zero Intensity yields no biological influence. Positive Spread uses the origin hex plus σ rings, with 1 + 3σ(σ + 1) unrestricted hexes. Channeling preserves the count and Focusing preserves the radius and applies concentration once.

Life acts on existing biological material. Positive Life permits restoration, growth, regeneration, and treatment of ailments. Negative Life permits deterioration, withering, disease, and blight. Life alone creates no living organisms. The interpreter reports biological influence and Power. The witch declares the application and the GM adjudicates its effects.

Instantaneous Life applies once. Persistent Life sustains influence on the same recipient without adding another numerical healing or damage result each round. Continuous Life reapplies each completed round. Potential total Power is Power per round multiplied by completed rounds across the duration. Both sustained modes pay their ink cost upfront.

Standalone Light and Psychic use signed, aperture-adjusted Intensity and impose no automatic offensive Power or combat conditions. Compatible Psychic Synthesis adds signed Intensity before classification. Psychic illusions, memory alteration, telepathy, direct control, and damaging interactions remain open.

| Light Intensity | Classification |
|---|---|
| ι ≤ −3 | Magical Darkness |
| −3 < ι ≤ −1 | Darkness |
| −1 < ι < 0 | Dimming |
| ι = 0 | No illumination change |
| 0 < ι < 3 | Dim Light |
| 3 ≤ ι < 6 | Bright Light |
| 6 ≤ ι < 9 | Intense Light |
| ι ≥ 9 | Brilliant Light |

| Psychic magnitude | Positive | Negative |
|---|---|---|
| 0 | Neutral | Neutral |
| Greater than 0, below 3 | Comfort | Apprehension |
| 3 to below 6 | Affinity | Unease |
| 6 to below 9 | Charm | Fear |
| 9 or greater | Enchantment | Terror |

### Ward boundaries

Positive Ward Energy gives base Defensive Power Π₀ = ι. Negative Energy has undefined interpretation. Negative Spread creates Mental Ward, which has no physical boundary or aperture multiplier. Zero Spread creates Personal Ward on the six edges of its origin hex. Positive Spread creates Spatial Ward on the exterior edges of the origin hex and its natural rings.

Focusing preserves a connected portion of the natural boundary and gives Π = Π₀ × L₀/Lf. A restricted angle selects ⌈θ/60°⌉ of six sectors. Personal Ward keeps that many sides. Spatial Ward takes the same fraction of the clockwise perimeter starting at the forward edge, rounded to the nearest whole edge. An empty lens or 360° gives the whole enclosure. For base Power 3, one through six sides yield 18, 9, 6, 4.5, 3.6, and 3.

With an empty lens a physical Ward retains its natural enclosure. Channeling at any positive aperture through 360° creates a straight vertical barrier. Let L₀ be the length of the unchanneled exterior in feet. Each edge has length 5/√3 ft on the five-foot center-to-center hex grid. The starting height H₀ is 5 ft.

$$A=L_0H_0,qquad H=H_0rac{	heta}{30^circ},qquad L=rac{A}{H},qquad Pi=Pi_0$$

At 30° the barrier is longest and 5 ft high. As the aperture increases, height rises and horizontal length falls, conserving surface area. Calculate the dimensions without rounding to hexes. The diagram shows horizontal length from above. The witch declares the barrier's orientation at the table. Its length, height, and surface area are available as manifestation properties for future interactions. Geometry transfer, barrier durability, and absorption remain open.

## Law of Geometric Equilibrium

Geometric equilibrium, ω, is the normalized ink-weighted score from 0 to 1. The existing sigil algorithm combines 75% balance and 25% symmetry from recognized modifier ink. The moving dot shows the modifier ink's weighted midpoint. The central tolerance circle is an intentional drawing guide.

At ω ≥ 0.95 a valid inscription qualifies for the existing ink discount. The current implementation also grants smaller discounts below that score. Its maximum 20% discount is available only when balance and symmetry each reach 0.95 and the existing rounding reaches the maximum. The normalized score and the legacy ink calculation are distinct. Preserve the existing discount curve, component checks, numerical tolerance, and visual indicator. A single exclusive cutoff on ω would change the current behavior and requires a separate decision.

Apply the discount once to each qualifying sigil's ink subtotal. The enclosing spell circle, lens, and connection costs use their existing rules. Equilibrium affects ink efficiency. Manifestation Energy, Intensity, and Power are independent of it.

Equilibrium and runic saturation are independent. A geometrically balanced inscription can be oversaturated. Asymmetry and failure to reach equilibrium do not imply structural instability or trigger a magical mishap.

## 9. Synthesis, stages and resolution

Undirected synthesis combines compatible signed Power intensities before evaluating Power. Compatible Creation combines signed quantities. Matter must have the same defined material identity and compatible inherited structural changes. Incompatible synthesis preserves each manifestation for GM interpretation. Directed application uses explicitly connected targets, carries acquired properties through stages and conserves allocated Power. See [Elemental Laws](ELEMENTAL_LAWS.md) for scheduling and provisional thermal and material parameters. Registered names remain authored metadata.

## 10. Canonical pipeline and invariants

Recognition → structural diagnostics → normalized rune metadata and counts → signed energy/spread → base intensity or quantity → geometry and aperture → adjusted intensity/concentration → descriptor and mechanical outputs → staged interaction resolution → final manifestation and combat. Ink and equilibrium remain separate resource calculations. Recompute affected derived values after each approved interaction. UI, guide, previews, casting and combat read shared results rather than duplicating equations. Preserve saved rune IDs, geometry, links, stages, prepared snapshots and library compatibility. No new random mishap laws. Valid unregistered/asymmetric inscriptions are not inherently unstable.

## 11. Verification and open decisions

Test all examples above, signed zero, cancellation, fractional thresholds, κ endpoints, all layer counts, aperture 360 equivalence, unique deterministic cells, zero aperture, point effects, no NaN/infinity, quantity conservation, no standalone Creation damage, independent groups, and consistency between guide/preview/combat. Test saved/imported inscriptions and role limits. Player 5 sigils/3 stages; intended GM 7 sigils/5 stages, but source currently allows 7 stages: confirm before migration. Existing prepared ink timing also differs from earlier design; do not change in this math refactor.

Open decisions include Great Rune geometries and configured defaults, affinity scope beyond current behavior, point and subhex concentration, zero aperture, proposed Influence bands, and future transformation rules. The aperture lens sets one conservation mode for the entire inscription.
## Campaign time and Chronomancy

Temporal geometry schedules magic. The existing Temporal Lens still selects manifestation duration. A second, counterclockwise ring for application period is proposed. Its placement, scale, indexing, and relationship to casting time remain open.

Construction time measures drawing. Casting time runs from activation to initial manifestation. Manifestation duration measures the operating magical process. Application period is the interval between repeated effects. Physical persistence describes the resulting physical change after magic ends. Playback time is independent of all five.

The campaign world clock advances by explicit seconds or whole rounds and can be paused. The existing duration stops remain in their original units. No seconds-per-round conversion is assumed. A local clock and an individual manifestation clock can advance at rates distinct from world time. The dossier records casting, active, and completed processes and retains resolved physical results after expiration. Interruption and termination gameplay are pending.

Time is a Primordial Great Rune of Influence. Relative temporal rate is τ = 2^(λₜ × ιθ), with growth coefficient λₜ defaulting to one third. Rate 1 is natural time, higher rates accelerate time, and positive rates below 1 decelerate time. Signed Synthesis adds Intensity before applying this equation once. Time reversal and absolute stasis remain undefined.

Instantaneous Time has no assumed duration. Persistent Time maintains the rate. Continuous Time reapplies it on each completed round without compounding. Experienced time equals external duration multiplied by rate. The Temporal Lens uses external time. The GM determines any gameplay consequences.

The proposed periodic model uses frequency f = 1/T, completed count N = floor(t/T), and cumulative intensity ι_total = Nι for repeated applications of intensity ι. Initial application timing, cost, interruption, overlapping fields, and balancing remain open. A finite effect distributed across time and newly funded repeated effects require separate resource accounting. The scheduler does not execute recurring effects yet.

### Inscription material stability

Evaluate the material independently from recognition and interpretation. Base
reliability is a configurable value in [0, 1] for an otherwise valid
inscription. Common Ink starts at reliability 1. Casting records reliability as profile metadata.

Circular stability requires n ≤ C, with n counting composed sigils and C
the material's stable circular capacity. Greater stability requires g ≤ G,
with g counting recognized Great Rune inscriptions across those sigils and G
the material's stable Greater capacity. A sigil containing a Great Rune
contributes to both checks. Common Ink starts at C = 2 and G = 0 and lacks
Great Rune compatibility. Earthen Inscription is handled narratively. Historical material records remain readable.

The established six-instance runic advisory remains per modifier type per
sigil. An optional material runic threshold supplies a separate diagnostic.
Observed counts remain available to the mathematical engine. Capacity
overages and unsupported Great Rune inscriptions are stability advisories.
The Lab still evaluates them for experimentation and research. Casting an
unstable inscription requires GM adjudication.

### Organization of Theory

The Lab presents Energy, Spread, Intensity, and Stability as foundational
laws. Conservation, Independence, Composition, Manifestation Inheritance,
and Geometric Equilibrium are principles. Runic, Circular, and Greater
Saturation are conditions under the Law of Stability. Spatial geometry,
elemental conversions, and ink discounts are derived calculations or
elemental relationships. The reference reorganizes these topics without
assigning new law numbers.

### Temporal Application

The Temporal Lens retains its twelve duration steps. Its clockwise direction
means Persistent and its counterclockwise direction means Continuous.
Previously stored durations resolve as Persistence. A zero-duration
inscription still resolves once.

An Instantaneous inscription resolves once. Persistent magic creates once and maintains influence on the same manifestation. Sustained Force advances it on each completed application. Continuous magic repeats the resolved process, including Creation, each round. Each new projectile retains the original per-application travel. A known positive mass uses the existing specific Force rule. Directed Air has no approved travel model.

A round lasts six seconds. Partial periods grant no application. Persistent movement on the same manifestation uses the configured cadence, which defaults to one application per round. Continuous quantities accumulate over completed rounds, and each batch resolves with the same per-application properties. Both temporal modes pay their entire inscription and Temporal Lens cost at casting. Repeated damage, steering, and environmental results are adjudicated at the table.

## Force movable weight and physical substances

Available or allocated Force intensity moves a maximum weight in pounds
given by W_max = κ_F × |ι_F|. Use aperture-adjusted intensity where applicable.
κ_F is the configurable movable-weight coefficient in pounds per Intensity. A spent
allocation is counted once and removed from the available amount. Pushing, pulling, and lifting share this relationship. The propulsion-distance coefficient and Matter impact Power are separate.

Force can act on an existing object, creature, the caster, or a magical
manifestation. Players declare the physical inscription surface and its
orientation for the GM to adjudicate. Parchment, stone, shoes, brooms, walls,
weapons, and clothing can bear inscriptions. The two-dimensional Casting
Circle records the inscription. Sustained directional control remains undecided.

Material created with Matter, Water, or Air is real and survives the end of
magical activity. Instantaneous and Persistent Creation create or remove their
signed quantity once. Continuous Creation repeats that quantity at the end
of each completed round. The application-period setting continues to govern
eligible repeated Applications independently. No new upkeep costs apply.
Thermal phase changes preserve mass and quantity.

Water flows, unsupported Matter falls, and Air disperses. Ordinary physical
behavior resumes when sustained Force ends. The GM adjudicates falling
damage at one Power per ten feet. Magic cannot reproduce the essential magical
properties of its own inscription medium. The application records material
produced or removed and leaves subsequent physical changes to the GM.

## Matter footprints, Synthesis, and impact

Matter quantity follows signed Creation. A nonzero Matter sigil with zero or
negative Spread occupies one natural hex. Positive Spread uses the general
hex distribution rule. Geometry within the region is GM-adjudicated.

Synthesis of compatible Matter with a common material identity sums signed
quantity and natural hex budgets while preserving the common Spread and
identity. The aperture applies to the resulting footprint and preserves
quantity. Different material identities remain independent under the existing
compatibility rule.

Matter impact Power equals the magnitude of the allocated, aperture-adjusted
Force intensity. The Force travel equation applies. Other elemental impacts
use their own Power rules. The witch declares the shape and application, and
the GM adjudicates the form and determines any damage type.

## Casting ink and the Temporal Lens

For N six-second rounds, raw temporal cost is C_T = κ_T × [log10(1 + N)]².
Instantaneous casts add zero lens cost. Persistent and Continuous casts use
the same curve and the same single payment at casting. Final cost is
(C_inscription + C_T) / D, where C_inscription includes the existing
non-temporal costs and discounts and D is the Ink Cost Divisor. Current
playtest defaults are κ_T = 20 and D = 10.

### Inscription material affinity and efficiency

An inscription material can have a separate positive affinity coefficient for each element. The default is 1 and the configurable range is 0.25 to 2. Effective Intensity is the original resolved Intensity multiplied by the material affinity. Energy, Spread, recognition, and geometry remain as inscribed. Compatible Synthesis pools signed Intensity before applying the coefficient. Independent effects use their own coefficient. Application allocates effective influence under the existing conservation rules, and inherited results retain their properties in later stages.

Intensity-dependent laws use effective Intensity. Water, Matter, and Air retain their Energy-based creation quantities. Space evaluates its signed spatial exponential with effective Intensity. Time likewise evaluates its relative rate with effective Intensity. At the default Space coefficients, original Intensity -12 contracts up to 225 feet. A coefficient of 1.25 gives effective Intensity -15 and increases contraction to 465 feet.

Material consumption is the established base casting cost, including any Temporal Lens cost, multiplied once by the material's efficiency multiplier. Laboratory experiments and research proposals spend no material.

Stable sigil capacity, stable Great Rune capacity, Primordial support, and any configured runic threshold describe whether an inscription fits known material limits. An unstable construction remains available for theory and research. Casting outside stable capacity requires GM adjudication. Reliability does not define failure probabilities.
