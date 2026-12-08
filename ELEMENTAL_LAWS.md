# Euclidia — Laws of Elemental Alchemy

**Status:** Euclidia 2.0 implements conservation, signed synthesis, individuality, staged application and inheritance. Older design proposals below record the original planning context. The current implementation is described first. [Magical Laws](MAGICAL_LAWS.md) governs the underlying mathematical equations. The [Phase 0 inventory](ELEMENTAL_PHASE_0.md) records compatibility behavior and source dependencies.

## Law of Elemental Conservation

Every source sigil has one finite budget of transferable Power Π across the entire inscription. For a source with υ outgoing applications, count every outgoing application across all stages and allocate an equal share to each:

$$\Pi_j = \frac{\Pi}{\upsilon},\qquad \upsilon > 0$$

Synthesis links are outside the outgoing application count. A source with no outgoing applications requires no allocation. Preserve full numerical precision for each share through resolution. Stages determine when an application executes. The same budget persists across all stages.

| Source | Outgoing applications | Power per application |
|---|---|---:|
| Force with 12 Power | Three Matter sigils | 4 |
| Force with 12 Power | Matter in Stage I, Water in Stage II, Air in Stage III | 4 |
| Force with 40 Power | Five applications | 8 |

Track each share and its expenditure back to the original source sigil and application. Synthesis, branching, and later transformations must preserve that provenance and cannot recreate a spent share. A manifestation may inherit an acquired property without spending Power again. For example, Water frozen in one stage remains frozen when a later stage reads that state.

Conservation rules for material quantities and persistent influences require separate review. This law supplies a Power allocation rule. Each approved elemental transformation still defines how it uses the allocated share.

## Manifestation laws and provisional balancing

- **Signed synthesis.** Same-element Power effects combine signed base intensity before applying the shared aperture coefficient and Power curve. Two −18 Heat manifestations give −36 intensity and 72 cold Power. Compatible Creation effects sum signed quantities. Different Matter identities and incompatible structural histories remain separate. An undefined synthesis is a neutral interpretation notice.
- **Stage ordering.** At a stage, compatible synthesis resolves before applications read their stage snapshot. Thermal contributions to the same target accumulate before commit. Existing same-stage Color Spray can refract through Water cooled in that stage. Cycles are diagnosed and each valid edge resolves at most once. The original sigils retain allocation provenance through synthesis. Previously reserved contributions are unavailable for later transfers of the same property.
- **Matter.** From Spread −6 through +6 the spectrum is Crystal, Refined metal, Metal, Stone, Clay, Compacted earth, Loose earth, Gravelly soil, Coarse sand, Fine sand, Silt, Powder, Fine dust. Material identity is undefined beyond the spectrum. Quantity and saturation remain available. The provisional natural cell budget is the ceiling of absolute pounds multiplied by the material coverage coefficient. The default coefficients progress from 0.10 to 1 hex per pound. The legacy impact-density scale is separate. Force records travel and moves the affected footprint while retaining material identity, quantity and inherited properties.
- **Thermal influence.** q equals cumulative allocated signed intensity divided by absolute quantity. Zero quantity has no thermal ratio. Units are gallons, pounds, and cubic feet as appropriate. This is a magical model. The values do not represent real specific heat or physical temperature.
- **Water.** Default q landmarks are −2 extremely cold ice, −1 completely frozen, −0.5 partial ice, −0.2 freezing onset, 0 ambient, +0.4 warm, +0.8 boiling onset, +3 partial steam, +6 completely vaporized, and +8 superheated. Fractions interpolate between the onset and completion bounds while conserving quantity. Later heating first reverses earlier cooling.
- **Other materials.** The thermal registry supports wood charring at +2 and possible ignition at +3 under suitable conditions, clay firing at +4, metal softening at +5 and melting at +8, stone melting at +10, and crystal melting at +12. Fired clay and charred wood retain their structural changes. Wood is a registry response; no canonical Wood creation geometry is assigned. Unspecified reactions retain the source material.
- **Air.** The provisional signed pressure index scales quantity by the configured pressure coefficient and compression factor, dividing by actual coverage or one for point effects. This index conveys reduced pressure and compression. Force can direct Air using existing propulsion behavior. The pressure index supplies no damage.
- **Safety.** The experimental controls default to 128 graph edges and 512 natural Matter cells. The supported parameter ceilings are 2048 edges and 4096 natural Matter cells. Exceeding the graph limit resolves effects independently. A limited footprint exposes the difference between requested and displayed cells without reducing signed material quantity.

**Lab → Theory** reads the same evaluation and resolution functions as the Lab. Balancing settings and material descriptions persist on the device. Restoring Theory defaults leaves other game settings intact.

## Original proposed general laws

1. **Elemental Synthesis.** A nondirectional connection can combine compatible manifestations. Synthesis is commutative, so `A ⊕ B = B ⊕ A`. Only compatible quantities with appropriate units may combine. Combining effects must not duplicate their contributions. Eligibility, cancellation, overlap and grouping remain open.
2. **Elemental Application.** A directional connection applies some of the source's properties to the target. In general, `A → B` and `B → A` differ. Heat acting on Water is an application to Water. Reversing the link would require its own law.
3. **Manifestation Inheritance.** Changes survive subsequent stages until a transformation explicitly changes or removes them. Cooling Water, refracting Light through the resulting ice, and applying that optically altered manifestation to Ward should carry acquired properties across both transitions. The current cloak and prismatic conditions remain compatibility behavior until the new optical laws are approved.
4. **Sequential Transformation.** Each stage reads the states produced by the preceding stages. Propose evaluating all connections within a stage against one starting snapshot and committing accepted changes together. Array order and drawing order must not choose a result. Conflicting writes, the timing of synthesis, and same-stage Color Spray require explicit policies before cutover.

## Proposed state model

A state is keyed by manifestation identity, with originating sigil IDs retained even when a group produces a derived state. A cast result contains initial states, stage histories, final states, and the outputs derived from them. Keep derived state separate from serialized rune and inscription geometry.

| State group | Proposed typed fields |
|---|---|
| Identity and diagnostics | Manifestation ID; originating sigil IDs and rune IDs; canonical element; elemental family and tier for each origin; recognition and structural diagnostics; saturation excess ξ by modifier and total. |
| Runic input | Intrinsic energy ν, signed runic energy ε, spread σ, magical intensity ι and adjusted intensity when applicable. If the pipeline needs raw and affinity-adjusted energy, name both explicitly and preserve current affinity placement. |
| Material | A discriminated Water, Matter or Air quantity with coefficient κ, signed amount μ and units of gallons, pounds or cubic feet. Concentration ρ is a separate value with units per hex. Optional composition, mass, physical volume, density and phase appear only when supported by an approved law. |
| Acquired properties | Optional thermal influence and state; kinetic influence, direction and travel; optical illumination, transmission, reflection, refraction and scattering; biological restoration or suppression; psychic and perceptual effects. Use named properties with applicable units and source references. Omit fields for which no law yet supplies a value. |
| Space and protection | Origin and displacement; actual selected cells and hex budget; aperture, mode and coefficient ζ; duration; optional containment and spatial relationships. Record defensive Power and interception facts where supported. |
| Mechanical outputs | Offensive, defensive and restorative channels for Power Π, plus movement, conditions and target scope. Derive these from the same resolved state used for geometry and prose. Keep display rounding in the appropriate projection. |
| Transferable Power | A cast-level record keyed by original source sigil. Record available budget, outgoing application count, share and expenditure per application, with references to any derived states that carry its provenance. |
| Resources | Normalized geometric equilibrium ω, existing discount details and ink cost. Carry these alongside the result. They remain independent of alchemical transformations and combat. |
| History | Stage number; source and target state references; connection kind and graph references; affected property keys; previous and resulting values; provenance of contributing inputs. |

For the first adapter, use TypeScript types that distinguish material kinds and units and carry absent properties explicitly. Populate them from existing helpers. In particular, the compatibility layer must distinguish raw ε, current effective sigil energy, scaled nonmaterial output, μ and ρ. Keep Power in the mechanics projection and expose a derived value with a named channel. A temporary adapter may project the overloaded legacy `ElementEffect.energy` for callers until they migrate.

### Elemental identity and save compatibility

Today, `evaluate` infers the element from the recognized rune name, with Fire → Heat and Earth/Materia → Matter normalization. Signedness, display colors, and some settings also consult names. A custom Great Rune name therefore does not by itself select its Fundamental counterpart's laws. Recognition already has a stable rune ID and geometry. Tier and intrinsic energy already round-trip through the library format.

Propose an optional canonical `elementId` for elemental runes. A rune's ID, authored name, description and geometry remain its individual identity. Its canonical element selects family, applicable laws, signedness defaults and element settings. A legacy rune without the field continues through current name and alias resolution. Preserve unknown legacy names and their current fallback behavior. An explicit ID should be validated on import, exported when present, and included in rune conflict checks without rewriting existing rune or inscription keys. Audit color overrides, Workshop affinity input and rune editing before adding the field. Approve the storage compatibility policy and how editors select an element before introducing metadata or assigning any existing Great Rune an element.

## Conservation in the proposed resolver

Before stage execution, enumerate outgoing application edges per original source across the whole inscription and reserve their equal shares. Give each application a graph identity scoped to the cast. The stage scheduler reads its assigned share and records its expenditure against that allocation. If the same application is encountered again or two derived states rejoin, their references identify the same allocation. The proposed ledger rejects duplicate spending and keeps allocations from distinct sources distinguishable through synthesis.

Every transition should record what it **reads**, **contributes**, **transfers** or **consumes**. Record inputs by state revision and originating contribution. An inherited frozen state can reference its original transformation without recording a new expenditure. Keep decisions about unused allocations, applicability and the transfer of non-Power properties explicit when those rules are reviewed.

| Case | Options and approval needed |
|---|---|
| Multiple outgoing applications | Split Power equally by the complete outgoing application count. Verify that part, link and stage ordering leave the shares unchanged. Review read-only references and consumption separately for non-Power properties. |
| Multiple incoming applications | Batch compatible contributions by target, property and unit. Decide how additive contributions, cancellations and incompatible writes merge. Preserve every source reference when a single event aggregates several inputs. |
| Synthesis groups | Form compatible components and track each originating contribution once. Decide whether directed edges can establish pooling, how stages constrain membership, and how quantities, coefficients and overlapping footprints combine. |
| Repeated transformations | A later application uses its own reserved share. Replay or rejoining branches cannot spend an earlier allocation again. Review whether accumulated non-Power influence may contribute again. |
| Cycles | Stage snapshots can make a later-stage cycle finite when every edge resolves only once at its recorded stage. Choose whether to accept those cycles and whether same-stage cycles are conflicts or simultaneous reads. Iterative feedback would need separate approved limits. |
| Simultaneous interactions | Record proposals against the same starting snapshot and arbitrate by property. Options include an approved merge law, explicit priority or an unresolved conflict. Preserve same-stage legacy ordering until the policy is approved. |
| Shared vs. independent manifestations | Retain provenance IDs to distinguish independent source budgets from overlapping descendants of one allocation. Decide whether shared non-Power properties denote influence or physical transfer before totaling them. |

## Original resolution and migration plan

1. **Capture baseline and adapt inputs.** Add characterization fixtures before moving logic. Map recognized and evaluated sigils into typed initial states using confirmed equations. Keep saved schema, legacy aliases, equilibrium, saturation, ink and recognition intact. Add optional elemental identity only after the storage and editing policy is approved.
2. **Build a compatibility facade.** Extend the current `resolveManifestation` entry point to collect the existing pooling result, Water events, special cases, mechanical outputs, labels and final receiver IDs in one result per group. Initially keep legacy traversal where paths genuinely differ, and compare both results in tests. Preserve group order and current projections. Workshop previews and instant/prepared summaries should then read the same result. Adapt standalone Practice afterward.
3. **Introduce a single stage scheduler after rule approval.** Index links using existing stage normalization. Construct synthesis groups at the approved point in resolution, then apply directional transformations in stage order. Evaluate against snapshots, emit typed records of state transitions and propagate acquired properties to subsequent receivers. Start with the established Water thermal and kinetic behavior. Keep cloak, Prismatic Ward and same-stage Color Spray behind compatibility predicates until replacement behavior passes parity or a changed fixture is approved.
4. **Project final outputs and retire duplicate traversals.** Combat reads numeric effects and conditions, descriptions and generated titles read named facts and history, and geometry reads the same final recipient IDs and selected cells. A projection can format or group those records. It should not resolve connections or thresholds again. Keep registered names and authored descriptions in the library layer. Remove each legacy branch only once all of its consumers agree with the resolved result or an approved change explains the difference.

Introduce the confirmed allocator at the resolver boundary before the stage scheduler distributes Power. Characterize existing multi-target spells alongside the new expectations so any change from repeating source Power to sharing it is explicit. Regression tests should cover the three examples, fractional shares, zero outgoing applications, reordered edges, no duplicate expenditure after synthesis or rejoining branches, and frozen-state inheritance without another debit.

## Elemental responsibilities and open mechanics

| Element | Responsibility and decisions |
|---|---|
| Heat | Thermal transformation. Confirm thermal influence relative to recipient quantity, whether different materials use comparable ratios, and the thresholds for phase changes. |
| Water | Liquid material. Review how phase and acquired properties persist, transfer, or consume part of a material quantity. |
| Matter | Mass and structure. Review density assumptions, effective volume and the existing impact multiplier. |
| Air | Gaseous material. Review pressure, physical volume and the relation between existing concentration and speed. |
| Force | Kinetic influence. The confirmed rule splits transferable Power across all outgoing applications. Review how each target law uses its share and how travel and persistent motion behave. |
| Light | Illumination and optics. Review transmission, reflection, refraction and scattering for different materials and phases, including how these yield optical conditions. |
| Ward | Protection follows the boundary rules in [Magical Laws](MAGICAL_LAWS.md#ward-boundaries). Durability and interception outcomes remain open. |
| Life | Signed biological influence on existing material. Apply the Intensity-based Power and temporal rules in [Magical Laws](MAGICAL_LAWS.md#life-and-biological-influence). Specific biological effects and resurrection thresholds remain open. |
| Psychic | Signed emotional influence. Perceptual effects, damage, and other interactions remain open. |
| Void | Spatial relationships. Define the supported relationships before assigning effects or thresholds. |

Decide point manifestations and zero-hex concentration separately from ordinary coverage. Generalized pooling, non-Power conservation on branching, and same-stage conflict rules remain unresolved. The source allows seven GM stages. Confirm the proposed five-stage limit and its treatment of stored inscriptions before changing eligibility. Each decision should specify the affected compatibility examples before any numerical change.

### Final spatial outputs

The scheduler keeps initial states, before-and-after stage snapshots, and
allocation records for analysis and playback. The final spatial output
uses the remaining manifestations after all applications, including
independent effects and outputs acquired through the last committed stage.

| Established application | Target change | Source and spatial behavior |
|---|---|---|
| Heat to material | Accumulates signed thermal influence and updates material phase or structure | Uses the allocated Heat. The target retains its coverage. |
| Force to a compatible target | Adds directed travel and allocated Power | Uses the allocated Force. The target's existing footprint moves with it. |
| Light to eligible Water | Records refraction and the frozen-state flag | The target retains its footprint. Current compatibility behavior leaves the source Light independent. |
| Transformed material to Ward | Records compatible inherited properties | Both states retain their respective coverage. The Ward gains no source footprint. |
| Heat to Light | Retains the existing radiance interaction | Radiance uses allocated Heat and the final recipient's aperture concentration. |
| Undefined application | Leaves the target state intact | Leaves an independent source. The allocation log can record a reservation, with no expenditure. |

A source whose transferable Power or intensity was fully used by defined
applications leaves the final spatial output. Unspent contributions and
independent effects retain their existing footprints. A source updated by an
incoming application in the same stage represents a new output of the stage
snapshot. Range is the furthest remaining origin plus that manifestation's
own travel. The affected-hex readout counts distinct occupied positions.

The Lab previously combined a last-target heuristic with a separate
spent-source check. Playback and new cast snapshots used all final
interpreter states, including sources with no remaining spatial output.
The three views now use the same remaining outputs. The full interpreter
state still supports existing combat compatibility calculations.

An authored Invisibility description describes the GM's interpretation.
When the Light step is undefined, independent Light can legitimately keep
its 19-hex footprint. The current defined Water refraction path also leaves
the source Light independent. A Ward inheriting optical or thermal properties
keeps its own personal coverage. Existing cloak and prismatic compatibility
predicates remain in the combat interpreter. They supply no spatial
inheritance rule, and the Lab distinguishes their authored descriptions
from the resolved footprints. Any optical rule that absorbs Light, consumes
the transformed medium, or mechanically grants invisibility through another
sequence requires design approval.

### Experimental Force movement in 2.2

Force applied to Heat projects it by `d = k_F |ι_F|`. Force applied to
material uses specific Force `φ = ι_F / m` and travels `d = k_F |φ|`.
Both use the resolved, allocated Force intensity. The provisional
coefficient `force.distance` starts at 5 feet per unit and is configurable
in **Lab → Theory**. Matter supplies its mass in pounds. Water uses a fixed
approximation of 8.34 lb per US gallon, with mass retained through thermal
phase changes. Air has no established mass model. An unknown, zero, or
invalid mass supplies no distance. The allocation remains visible.

Displacement sets the target manifestation's origin. Force changes its
travel from that origin. The interpreter retains fractional distances.
The Lab shades the resolved impact footprint and marks the intervening
path separately. Heat retains its thermal Power. Existing compatible
combat effects and nonmaterial interactions such as Light and Ward retain
their earlier rules. Collision, impact mechanics beyond existing rules,
negative Force direction, sustained propulsion, and additional compatibility
remain open.
## Elemental Balance settings audit

| Previous parameter | Disposition |
|---|---|
| Water thresholds `extremeIce`, `frozen`, `partialIce`, `freeze`, `warm`, `boil`, `partialSteam`, `vaporized`, and `superheat` | Active under Water. They control phase labels, fractions, or both. |
| Water threshold `ambient` | Retained under Water. It participates in the increasing-order validation of the configured thresholds. |
| Clay `harden`, Metal `soft` and `melt`, Stone `melt`, Crystal `melt` | Active under Matter. Refined metal uses the Metal thresholds. |
| Wood `char` and `ignite` | Hidden legacy controls. No current Matter inscription resolves to Wood. Saved values and interpreter definitions remain available. |
| Force `distance` | Active under Force. Used by both nonmaterial and mass-based propulsion. |
| `temporal.applicationSeconds` | Active under shared Temporal Application. Sets Persistent Force cadence. Continuous processes use the established six-second round. |
| `air.pressure` | Hidden legacy control. The current airflow interpreter has no pressure consumer. Saved values are retained. |
| `graph.maxEdges` | Hidden technical constraint. The resolver still honors the saved cap. |
| Matter descriptions | Retained under Matter as campaign prose. Material selection still follows the existing Spread spectrum. |
| Elemental Affinity | Retained as a shared Energy multiplier for matching pure-element inscriptions. |
| Ward height and defense | Fixed by the Ward laws, with no configurable coefficients introduced. |
| Space output | The existing `space` coefficient key now means feet per Intensity. New settings default to 5. Existing numeric values are retained. |
| Time output | Existing provisional value remains editable. Time manifestation mechanics remain open. |
