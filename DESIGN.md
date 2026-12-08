# Euclidia — Magic System Design

## 1. Design Philosophy

Euclidia is a geometric, rule-based magic system inspired by Witch Hat Atelier.

Magic is not a collection of predetermined abilities. It is a language that can be learned, understood, and manipulated.

Players should be able to predict the consequences of an inscription by understanding its fundamental components. Experimentation, mathematical reasoning, creativity, and discovery are central to the experience.

### Fundamental Principles

- Magic follows consistent mathematical laws.
- Complex spells emerge from simple components.
- Players are not restricted to an established spell list.
- Knowledge is more important than character level.
- Greater magical effectiveness should reward thoughtful design.
- Incorrect inscriptions may produce unintended manifestations.
- Magic should be predictable rather than arbitrarily random.
- Existing tabletop spells provide inspiration, not mechanical requirements.

### Lore

Magic is theoretically accessible to anyone who possesses the necessary knowledge, materials, and skill.

Access to magical knowledge is restricted by institutions and individuals who benefit from controlling it.

Learning magic is therefore both a mechanical progression system and an important narrative experience.

## 2. Magical Hierarchy

### Rune

A rune is an individual geometric symbol representing a fundamental magical property or operation.

Runes are drawn using vertices on a polar coordinate grid.

### Sigil

A sigil is a circular inscription containing an elemental rune and, optionally, modifying runes.

A sigil defines an individual magical manifestation.

### Spell

A spell is an encompassing inscription containing one or more sigils.

Spells define relationships between sigils, manifestation geometry, duration, and combined effects.

A spell may contain multiple independent manifestations or a single interconnected manifestation.

## 3. Fundamental Elements

The ten fundamental elements and their mathematical families are listed in [Magical Laws §2](MAGICAL_LAWS.md#2-rune-families-and-knowledge-tiers).

### Heat

Governs thermal energy, allowing the generation and removal of heat.

An unmodified Heat sigil has zero Energy and Intensity and is described as Comfortable.

Amplification increases temperature.

Attenuation decreases temperature.

Possible manifestations include:

- Comfortable warmth.
- Heat.
- Fire.
- Intense fire.
- Cooling.
- Freezing.
- Extreme cold.

Heat is a signed quantity. Positive and negative thermal effects may oppose one another.

Fire and cold are manifestations of Heat rather than independent elements.

Fire begins at Intensity 5. See [Magical Laws §8](MAGICAL_LAWS.md#8-eighth-law--descriptors-and-power) for the signed thermal thresholds and Power scaling.

### Water

Governs the creation and manipulation of water.

Water volume is measured in gallons. See [Magical Laws §§5–6](MAGICAL_LAWS.md#5-fourth-and-fifth-laws--creation-and-concentration) for the confirmed Creation output and footprint rules and the actual-cell concentration and pending point and subhex conventions. The Lab shows signed volume as creation or removal and displays hex coverage. Water on its own has no damage Power. Force can supply offensive Power to a water jet. Fog and jets require positive Water.

Water carries cumulative specific thermal influence q. Allocated signed intensity is divided by gallons, producing proportional mixtures of ice, liquid water, and steam. The provisional boundaries and material responses are documented in [Elemental Laws](ELEMENTAL_LAWS.md#manifestation-laws-and-provisional-balancing).

### Matter

Governs the creation and density of solid physical substances.

Matter replaces the former Earth element.

Matter supplies corporeal substance measured in pounds. Air, Water, and Matter share the Creation rules in [Magical Laws §§5–6](MAGICAL_LAWS.md#5-fourth-and-fifth-laws--creation-and-concentration). Creation has no standalone damage Power. Force can supply impact Power when it propels material. Compatible Matter synthesis adds mass while retaining material identity. Net Spread selects material identity and natural coverage depends on quantity and the material coefficient.

Possible manifestations range from lightweight substances to extremely dense metallic materials.

Matter is not restricted to soil or stone.

Mass is an appropriate physical measurement, but material volume and density must remain conceptually distinct.

The relationship between mass, density, and volume is:

Mass = Density × Volume

For Force acting on Matter, impact Power equals the magnitude of the allocated, aperture-adjusted Force intensity once that magnitude reaches 4. The Force travel equation uses the material's mass.

Matter may eventually combine with Water and Light to produce plant-related manifestations. The precise rules for biological creation remain undecided.

### Air

Air is Creation measured in cubic feet. Fundamental Air has zero intrinsic Energy and Great Air has two. A bare Fundamental rune creates one cubic foot. Modified quantities use signed Energy and the configured output coefficient. Negative Energy removes Air. Spread governs distribution and compression. Force produces directed airflow. Air density, pressure, and travel remain unresolved.

### Light

Governs illumination, allowing the generation, concentration, dispersal, and suppression of light.

Amplification increases illumination.

Attenuation decreases illumination.

Sufficient attenuation reverses the manifestation, producing darkness by suppressing ambient illumination.

Light uses signed Intensity for illumination classifications. Positive Spread uses the origin hex plus the indicated number of rings. Standalone Light does not automatically deal damage or impose conditions.

Darkness is not a separate fundamental element.

Light may interact with physical substances through reflection, refraction, and spectral dispersion.

### Force

Governs directed movement, pressure, and propulsion. Applying Force to another manifestation can move it or turn it into a directed jet, blast, or projectile.

### Ward

Negative Spread creates a Mental Ward. Zero Spread creates a Personal Ward around the origin hex. Positive Spread creates a Spatial Ward following the exterior of the natural footprint. With positive Energy, base Defensive Power equals Intensity. Focusing increases physical defense in proportion to the boundary length removed. Channeling forms a straight vertical barrier and preserves its surface area and base defense. The witch declares its orientation. See [Magical Laws](MAGICAL_LAWS.md#ward-boundaries).

### Psychic

Psychic governs signed emotional influence. Positive Intensity ranges from Comfort to Enchantment, and negative Intensity ranges from Apprehension to Terror. Signed Synthesis lets compatible effects counteract. Psychic influence does not automatically deal damage or impose Charmed, Frightened, or other conditions. Memory alteration, telepathy, illusions, mind control, and damaging Psychic interactions remain future work.

### Life

Life, formerly Vitality, influences existing biological material. It is a Primordial Great Rune of Influence with intrinsic Energy 3. Its coefficient, 2 by default, scales the magnitude of aperture-adjusted Intensity. Positive Intensity produces Restorative Power and permits restoration, growth, regeneration, and treatment of ailments. Negative Intensity produces Offensive Power and permits deterioration, withering, disease, and blight. Zero Intensity has no biological effect. Life alone cannot create a living organism.

Instantaneous Life applies once. Persistent Life sustains influence on the same recipient without automatically repeating numerical healing or damage. Continuous Life reapplies each round and reports Power per round and total potential Power. Both sustained modes pay ink at casting.

**Allow Resurrection** is disabled by default. With the setting disabled, the original life of a deceased being cannot be restored. Biological repair and reanimation are distinct from restoring that original life. Enabling the setting permits GM-adjudicated resurrection. Ordinary healing alone grants no resurrection capability. Specific resurrection, reanimation, disease, and limb regeneration thresholds remain open.

### Magical scholarship

The magical laws and tabletop rules are GM references. The Library presents in-world scholarship. Euclid discovered and formalized Fundamental magic before Great Runes were known and authored *Fundamental Laws of Magic*. Louis Pasteur studies Life in *On the Nature of Vitality*. Albert Einstein studies Space in *On the Geometry of Space*. His *On the Nature of Time* remains planned.

### Space

Space is a Primordial Great Rune of Influence. It changes spatial distance independently of the transported mass and has no inherent Offensive Power. The interpreter reports alteration capacity separately from casting range. See [Magical Laws](MAGICAL_LAWS.md#space-and-spatial-distance).

Complete spatial contraction can connect two locations. A witch can traverse a momentary spatial connection and emerge at its counterpart. A Persistent connection can also admit other creatures and objects. The GM adjudicates destination familiarity, targeting restrictions, timing, and any indirect environmental or combat consequences.

Spatial expansion can provide access to an extradimensional space. Contents remain there when the connection expires, and reestablishing that same connection restores access. Its name remains open. The GM adjudicates unusual consequences when a connection is disrupted. These are tabletop principles. The app calculates signed alteration, coverage, and duration.

Historical Void records retain their identities, geometry, and registered descriptions.

## 4. Modifying Runes

There are five fundamental modifying runes. The modifier region has two concentric vertex rings and supports as many valid modifier instances as fit on the grid. Older inscriptions retain their stored geometry and may need editing if they use the retired outer vertex ring.

### Amplify

Each Amplify adds one unit of Energy and each Attenuate subtracts one. Signed elements allow negative Energy. Positive-only elements stop at zero. The element constant converts Energy to elemental output.

Its specific meaning depends on the element:

- Heat: increases thermal energy.
- Water: increases water quantity.
- Matter: increases mass. Density also depends on volume.
- Air: increases the volume created.
- Light: increases illumination.
- Force: increases force strength.
- Ward: increases Defensive Power.
- Psychic: increases mental influence.

### Attenuate

Decreases the fundamental strength associated with an elemental rune.

For signed elemental quantities, sufficient attenuation may reverse the manifestation.

Examples include Heat becoming cold and Light becoming darkness.

### Disperse

Increases the spatial extent of a manifestation.

Dispersal distributes available magical energy across a larger region.

Increasing manifestation size should generally reduce intensity when the amount of available energy remains unchanged.

### Condense

Decreases the spatial extent of a manifestation.

Concentration may increase intensity without increasing total available magical energy.

### Displacement

Displaces a manifestation or contributes to directed travel.

Each Displacement rune contributes 5 feet.

The distinction between origin displacement and travel distance is important:

- Origin displacement determines where a manifestation begins.
- Travel distance determines how far a manifestation moves.

Force applied to another sigil may convert displacement into directed movement.

## 5. Mathematical Laws

See [Magical Laws](MAGICAL_LAWS.md) for signed Energy and Spread, piecewise Intensity, Creation, hex coverage, aperture conservation, and Power. Range is the distance from the caster to the effect origin and is set by Displacement. The specification records pending decisions on affinity, pooling, and gameplay rounding. The historical [Phase 0 inventory](MATH_PHASE_0.md) records the pre-consolidation runtime differences. Recognition preserves drawing geometry. Structural diagnostics report per-type and total excess above six without blocking an otherwise valid cast.

### Standalone sigil review

Review each element in Element Scales, Sigil Analysis, and the casting preview before calibrating its linked interactions. Use the same comparison cases for each element: a bare rune, one Amplify, one Attenuate, net Condense, net Disperse, and a changed `k`. Include a combined casting when the element supplies different output or combat values after linking.

| Element | Standalone review reference |
|---|---|
| Heat | Signed Intensity determines the descriptor. See [Magical Laws §8](MAGICAL_LAWS.md#8-eighth-law--descriptors-and-power) for signed thermal thresholds and Power scaling. |
| Water | See [Magical Laws §5](MAGICAL_LAWS.md#5-fourth-and-fifth-laws--creation-and-concentration) for signed gallons. Water alone has no damage Power. Force-driven jets use Force Intensity for damage. |
| Ward | Positive Intensity supplies base defense. Focusing scales defense by boundary length without intermediate rounding. |

The remaining standalone reviews cover Matter, Air, Light, Force, Psychic, Space, and Life. For each one, settle the output and units, the role of Spread, the meaning of negative Energy if supported, and whether the sigil itself deals damage or supplies an effect for another element to use. Record the resulting rule in the element's section of this document.

### Numerical Implementation Status

The mathematical engine has evolved during development.

Before changing numerical behavior, inspect the current implementation in evaluation.ts, elementalLaws.ts, equilibrium.ts, spellGeometry.ts, and combat.ts.

Document the actual current elemental coefficients, thresholds, condensation behavior, and rounding rules separately from intended future changes.

Do not restore superseded formulas merely because they appeared in an earlier version of the design.

## 6. Magical Equilibrium

Sigil equilibrium measures how evenly modifier ink is balanced around the center. Only recognized modifier strokes in the outer region contribute. Rune identities, the elemental rune, and decorative rings do not contribute.

Each grid connection counts as one ink unit for equilibrium. A connection spanning more than one radial ring interval counts one unit per interval. For example, an arrow with a two-interval stem and two one-unit arms contributes four units.

Each stroke segment contributes its ink units multiplied by its midpoint vector from the center. Balance is one minus the magnitude of the sum of those vectors divided by the sum of their individual magnitudes.

Symmetry is the highest ink-weighted fraction of connections that overlap their original geometry after a nonzero grid rotation or a reflection across a compatible axis through the center. Rune identities and stroke drawing direction do not affect the comparison.

Raw Equilibrium = 0.5 + 1.5 * (0.75 * Balance + 0.25 * Symmetry)

Round raw equilibrium up to the next 0.05. The maximum is 2.00, and both balance and symmetry must be at least 95% to reach it. Otherwise, the score is capped at 1.95. An unmodified sigil has a neutral score of 1. Rotating the complete inscription does not change the score. Equilibrium reduces the cost of rune strokes, as defined in section 8.

Whole-spell equilibrium is a possible extension of local sigil equilibrium. Its final gameplay role remains subject to verification and refinement.

## 7. Magical Affinity

A practitioner may possess an affinity for a particular element.

The current prototype associates elemental affinity with appearance themes.

| Theme | Element |
|---|---|
| Ember | Heat |
| Midnight | Water |
| Forest | Air |
| Parchment | Light |
| Charcoal | Matter |
| Silver | Force |
| Rose | Psychic |

The Game Master may configure the strength of the affinity multiplier.

The established configurable range is 1.00 to 2.00.

Affinity bonuses apply to pure manifestations of the matching element.

Mixed-element spells do not automatically receive an affinity bonus.

Eventually, magical affinity should become a character property independent of cosmetic appearance.

## 8. Ink Consumption

Magic requires physical inscription.

A drawn sigil uses whole-ink ring costs of 9 for the elemental ring and 18 for the modifier ring, rounded down from the circumferences at radii 1.5 and 3. Each single grid step drawn in a rune costs 1 ink. A line spanning two steps costs 2 ink. In the elemental region, a chord skipping a neighboring vertex or passing through the center counts as two steps.

Each 0.05 of equilibrium above 1.00 discounts total sigil ink by 1%, up to 20% at 2.00. Invalid sigils and scores at or below 1.00 receive no discount. A sigil has the same ink cost whether drawn on its own or embedded in a spell. Guide vertices, zoom, and decorative elements do not affect the cost. The enclosing spell circle costs 54 ink. The aperture costs 3.5 ink per 30 degrees drawn, up to 42 ink. Each temporal step has a base cost of 4.25 ink with triple stroke weight, so it costs 12.75 ink per step and up to 153 ink for 24 hours. A zero aperture or Instantaneous duration adds no ink for that arc. Routed connections retain their canonical drawing-length charge.

Ink is not consumed during ordinary experimentation in the Lab.

Ink consumption during actual spell preparation and casting belongs to the future resource system.

## 9. Polar Inscription Geometry

All rune and sigil construction uses polar geometry.

The Cartesian prototype has been abandoned.

The Casting Circle uses a polar grid containing:

- A central elemental region.
- An outer modifying region.
- Fixed vertices arranged in concentric rings.
- An encompassing circular boundary.

Elemental runes belong in the elemental region.

Modifying runes belong in the modifying region.

The Rune Registry determines a rune's category from the region containing its drawing vertices. A rune cannot use vertices from both regions. Recognition respects these same regions.

Rune recognition accepts valid 60-degree grid rotations regardless of legacy orientation metadata. Modifier placement follows the existing outer-grid rules. Registry additions and imports reject geometry that already recognizes as another rune. The rune editor derives elemental or modifier classification from the occupied grid, and inscription material profiles govern Great Rune compatibility.

Reflection is not automatically equivalent to rotation.

Rune geometry is defined by the Game Master and must be preserved.

## 10. Spell Assembly

Player inscriptions allow up to five sigils and a configurable stage limit from one to three. GM Laboratory construction limits independently allow one to fifteen sigils and one to seven Application stages. Previously registered inscriptions retain their full geometry, with internal support for up to twenty-four sigils. A stage is the sequential interaction stage on a connection, with new links starting as Synthesis and subsequent clicks advancing directional Application stages. These ceilings apply regardless of proficiency. An older or imported inscription outside the role limits can be retained for reference without becoming eligible for that role's casting.

Sigils occupy predetermined geometric positions.

| Sigils | Arrangement |
|---|---|
| 1 | Center |
| 2 | Opposite positions |
| 3 | Triangular arrangement |
| 4 | Four evenly spaced positions |
| 5 | Pentagon |
| 6 | Hexagon |
| 7 | Hexagon with central sigil |

Fixed arrangements support predictable symmetry and recognition.

Sigils may be connected using directional relationships.

Connections define how manifestations interact.

A connection from Heat to Water is not necessarily equivalent to a connection from Water to Heat.

Bidirectional relationships may be represented by opposing connections.

Adjacent connections may follow circular arcs.

Other connections may use straight chords or radial segments.

Connections must not be automatically reversed according to energy magnitude.

## 11. Manifestation Geometry

Spell manifestations use a hex grid. The casting inscription retains its circular frame and its temporal and aperture lenses. Older inscriptions retain their stored family value for recognition and transfer, and both legacy families use the same hex preview.

### Aperture

[Magical Laws §7](MAGICAL_LAWS.md#7-seventh-law--aperture-conservation) defines Channeling and Focusing.

The aperture lens selects coverage in 30-degree steps. Clockwise preserves the affected hex budget, and counterclockwise preserves the unrestricted radius while narrowing coverage. The saved inscription records the mode. Older inscriptions use clockwise area conservation by default. The lens shows its direction at every angle, including 360°. Both modes use the same absolute angle and lens ink cost.

Full aperture selects the unrestricted footprint. Zero aperture retains localized behavior and existing coverage for nonzero budgets. Point and touch effects retain zero affected hexes. Area-conserving Wards retain the existing perimeter indicator for protected directions. A radius-conserving Ward at a partial aperture shows its selected hexes. The temporal lens retains its existing behavior.

### Gameplay Measurements

The engine retains exact dimensions internally.

Gameplay measurements should be presented using practical distances, typically rounded to increments appropriate for a tabletop grid.

Large manifestations may require larger measurement increments.

### Cohesive Manifestations

Explicit synthesis combines compatible signed intensities or compatible signed Creation quantities. Apply the Power curve after synthesis. Directed links stage applications against resolved properties. Unconnected manifestations remain independent. An undefined synthesis retains both effects and presents a neutral notice for GM interpretation.


## 12. Temporal Inscription

Duration is determined by the outer temporal inscription.

The established temporal scale is:

| Index | Duration |
|---|---|
| None | Instantaneous |
| I | 1 round |
| II | 2 rounds |
| III | 3 rounds |
| IV | 5 rounds |
| V | 1 minute |
| VI | 5 minutes |
| VII | 10 minutes |
| VIII | 30 minutes |
| IX | 1 hour |
| X | 4 hours |
| XI | 8 hours |
| XII | 24 hours |

Temporal markings belong to spell and casting functionality rather than ordinary rune creation.

The temporal index does not independently determine offensive Power.

## 13. Elemental Interactions

Connected sigils produce effects through elemental relationships.

The following table represents established interaction concepts and possible manifestations. It is not an assertion that every listed interaction is fully implemented.

| Elements | Possible manifestation |
|---|---|
| Heat + Water | Ice, chilled water, hot water, steam |
| Heat + Matter | Frozen material, heated material, molten material |
| Heat + Air | Cold air, heated air, scorching wind |
| Heat + Light | Thermal illumination |
| Heat + Force | Directed thermal manifestation |
| Heat + Ward | Thermal protection |
| Water + Matter | Damp material, mud, slurry |
| Water + Air | Humidity, mist, fog, spray |
| Water + Light | Refraction, optical effects |
| Water + Force | Directed water jet |
| Water + Ward | Water barrier |
| Matter + Air | Dust, airborne particles, sandstorm |
| Matter + Light | Illuminated or darkened material |
| Matter + Force | Propelled material |
| Matter + Ward | Reinforced barrier |
| Air + Light | Atmospheric illumination or darkness |
| Air + Force | Pressure wave |
| Air + Ward | Wind barrier |
| Light + Force | Directed light |
| Light + Ward | Optical protection |

Interactions depend on direction, relative strength, geometry, and other relevant properties.

The Spell Creation Lab has a shared **Interactions** cheat sheet for players and the GM. It lists the combinations currently interpreted and identifies the thresholds or inputs that explain their results. Narration describes the computed effect. The Power, ink, targeting, and duration rules remain the mechanical authority. Calibrate each element?s constant against a bare sigil, a densely modified sigil, and representative combinations. Broader pooling and any changes to combat thresholds require playtesting.

For directed spells, the diagram shows the valid receiving sigils at the highest connection stage, using their normal rune colors and footprints. Each unpooled Ward that supplies defense also appears at its own origin, including a Ward that supplies Power through an outgoing connection. Independent groups have separate previews. A group with only undirected connections uses the participating sigils' footprints. Decorative spectral bands are deferred until they can be expressed as a general rule.

| Working interaction | Result and governing input |
|---|---|
| Matter + Water | The ratio of Water energy to combined Water and Matter energy determines dampness, saturation, mud, slurry, or muddy water. Mud begins at 30%, slurry at 65%, and muddy water at 90%. |
| Air + Water | Water intensity changes fog density. |
| Air + Matter | Matter intensity sets dust density. |
| Force → Water | Force intensity 3 begins offensive Power. Intensity 8 produces a pressurized jet. Water volume and travel are separate. |
| Force → Matter, Air, or Light | Force drives the target effect, with Power derived from the existing interaction thresholds. |
| Light or another element + Ward | The linked effect contributes to the barrier's description. Ward determines its protective Power. |
| Cold → Water, then Light → Water, then Water → Ward | Cooling and refraction recognize a spectral interaction. When Ward receives the final link, the diagram uses its barrier geometry and its gray rune color. This is a playtest recipe; layered wall mechanics remain open. |

Inspirational examples include wind, fog, and protective walls from the [D&D Free Rules spell descriptions](https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions). Euclidia resolves those kinds of effects with its own inscriptions, Power, and resource rules.

Multiple thermal effects applied to the same target should be combined before determining the resulting temperature or phase.

Equal opposing thermal effects may cancel.

Unrelated effects should not automatically cancel merely because they have equal numerical Power.

## 14. Example Spells

### Fire Bolt

A directed manifestation of fire.

A Heat sigil produces sufficient thermal intensity to generate fire.

A Force sigil applies directed movement to the Heat manifestation.

Displacement determines the origin. Force travel follows the experimental projection and mass rules in Elemental Laws.

The spell's damage and range are calculated from its inscription rather than copied from Dungeons & Dragons.

### Fireball

A displaced manifestation of fire with full aperture.

The manifestation originates away from the caster and covers the surrounding hexes.

Increasing its size without increasing available thermal energy reduces its intensity.

### Burning Hands

A directed conical manifestation of fire originating at the caster.

Its thermal intensity and spatial extent determine its effectiveness.

### Cone of Cold

A directed conical manifestation of sufficiently intense cold.

### Color Spray

A prismatic manifestation produced by combining Water, negative Heat, and Light.

Cooling is applied to Water to create ice.

Light is applied to the resulting material to produce spectral dispersion.

The manifestation displays a cohesive rainbow-shaped region.

Weak illumination may be harmless.

Sufficiently intense illumination may cause blindness while the target is exposed.

Color Spray is not inherently a damaging spell.

### Fog Cloud

A manifestation produced by combining Water and Air in appropriate proportions.

### Shield

A directional Ward manifestation.

### Mental Ward

A Mental Ward uses negative Spread to protect the mind.

These examples illustrate the intended magic system. They are not mandatory hardcoded spell definitions.

## 15. Spell Registration and Recognition

A registered spell is a named, canonical inscription.

The Game Master creates an inscription in the Lab and registers it with a name and description.

The application automatically records the relevant inscription geometry and relationships.

The Game Master should not need to manually configure recognition thresholds.

### Recognition Rules

A registered spell should be recognized when an equivalent inscription is drawn.

Permitted equivalence includes rotational symmetry.

The following properties should remain meaningful:

- Rune identities.
- Rune quantities.
- Relative rune placement.
- Sigil composition.
- Relative sigil placement.
- Directional connections.
- Geometric family.
- Aperture.
- Duration.

A different inscription may produce a similar manifestation without being the same registered spell.

Changing the number of Amplify, Attenuate, Disperse, Condense, or Displacement runes creates a potentially distinct inscription.

Such changes represent opportunities for magical innovation.

### General Interpretation

Unregistered spells must still produce mathematically valid manifestations.

A spell does not need a recognized name to function.

The engine evaluates what an inscription does independently of whether it has been registered.

### Player Innovation

Players may submit original inscriptions for Game Master approval.

Approved player-created spells remain distinguishable from Game Master-created spells.

The Spell Registry manages active spells, inactive spells, and pending submissions.

## 16. Combat Philosophy

The following combat mechanics are established design intentions. Their complete implementation is planned.

Euclidia does not rely on conventional Dungeons & Dragons saving throws.

Instead, magical combat emphasizes preparation, understanding, positioning, and counterplay.

### Offensive Power

Offensive manifestations possess Power derived from their relevant intensity or effectiveness.

Damage is measured in Power. Compatible mitigation reduces offensive Power before it is applied.

Not every manifestation deals damage.

### Tabletop Adjudication

The interpreter calculates manifestation properties. The witch declares the application, direction, sustained directional control, and the shape and physical form of any created material. The GM adjudicates those choices using the computed Power, quantity, range, and coverage. The GM determines the damage type when the application deals damage.

Witches may draw inscriptions on physical surfaces, including clothing, parchment, tools, walls, and stone. Created substances remain after the magic ends. Magic cannot reproduce the magical properties of its own inscription medium. The GM adjudicates gravity and other environmental consequences. Falling damage is 1 Power per 10 ft.

For example, a witch may shape manifested stone into a pointed projectile or a blunt object using the same Matter interpretation. The GM determines the damage type from how the witch uses the stone.

### Defensive Power

Protective manifestations possess defensive capacity.

Ward provides general-purpose magical defense. Mental Ward protects the mind. Personal and Spatial Wards intercept effects along their protected boundary. Use the boundary-based calculations in the [Magical Laws](MAGICAL_LAWS.md#ward-boundaries). Durability and damage absorption remain under review.

### Countermagic

Compatible manifestations may oppose one another.

For a fully overlapping, compatible attack and defense:

Remaining Offensive Power = max(0, Attack Power − Defensive Power)

If the defense completely neutralizes the attack, no offensive damage remains.

Excess defensive Power does not automatically damage the attacker.

An offensive counter may threaten the attacker only if its own properties and geometry allow it to reach them.

### Elemental Compatibility

Examples of possible counterplay include:

- Cooling opposing fire.
- Water extinguishing fire.
- Darkness suppressing illumination.
- Ward intercepting physical or elemental attacks.
- Mental wards opposing Psychic effects.

Compatibility and spatial overlap must be considered.

Equal numerical values alone do not guarantee cancellation.

### Perfect Cancellation

Exactly matching and neutralizing an incoming manifestation may deserve a gameplay reward.

The specific reward has not been determined.

## 17. Encounter Types

### Brawl

A Brawl emphasizes preparation and resource management.

The enemy declares an action, every player receives one response opportunity in any order, and the GM resolves the responses and the incoming action before the next cycle. Responses can include movement, support, healing, instant inscriptions, prepared activations, and a pass.

The provisional resolution order is evasion, compatible interception, remaining incoming effects, offensive responses, then effects with other timing. Defeating the enemy with an offensive response does not automatically cancel its declared action. Compatible counters still require the appropriate geometry, direction, and overlap. The GM adjudicates unusual results.

Prepared inscriptions are consumed when used.

Knowing a spell does not mean possessing unlimited prepared copies.

### Duel

A Duel emphasizes magical knowledge and rapid inscription.

Players may be shown an incoming inscription and challenged to construct an appropriate response within a limited amount of time.

Success depends on:

- Recognizing runes.
- Understanding elemental interactions.
- Understanding mathematical strength.
- Choosing appropriate geometry.
- Drawing accurately.
- Responding within the available time.

The final timing and resolution mechanics remain undecided.

## 18. Player Knowledge and Progression

Players should learn magic through experimentation, instruction, discovery, and practice.

Potential progression includes:

- Learning new runes.
- Understanding elemental relationships.
- Discovering registered spells.
- Developing original inscriptions.
- Improving drawing accuracy.
- Improving magical efficiency.
- Developing elemental affinity.
- Expanding permitted spell complexity.

Knowledge, proficiency, and resources progress independently. The GM sets instant capacity from one to five sigils, with two as the starting default. Novice, Apprentice, Adept, and Master are proposed titles for capacities two through five. Preparation always uses the full player limit. Progression requirements remain open.

## 19. Player Grimoire

The Grimoire is the player's personal record of magical knowledge. Players can record runes and sigils in Lab Notes and prepare spells in the Lab. The Character sheet tracks current and maximum Health, remaining Ink, Inventory, and Active Spells on the same local device.

Planned contents include:

- Known runes.
- Saved sigils.
- Known spells.
- Original spells.
- Personal notes.
- Prepared inscriptions.
- Casting history.

Knowledge and prepared resources must remain distinct.

A player may know a spell without having a prepared copy available.

## 20. Spell Preparation

The Lab offers recognition, glow, analysis, and unlimited practice ink. Preparation adds an inspection and confirmation step with access to references. Each confirmed copy stores its own ID, creation time, geometry, connections, stage markings, aperture, duration, and a cost snapshot. Updating a saved library entry leaves existing prepared geometry intact.

The approved resource rule is to spend ink once when finalizing preparation. Activation consumes the prepared copy, preserves spell knowledge, and allows targeting where appropriate. Until the casting and resource phase is implemented, the prototype still spends ink at activation. Instant casting will spend ink on a newly drawn inscription, including original spells, with no live recognition, glow, calculations, or preview.

### Ink infrastructure

Common Ink is the default for legacy drawings. Proposed varieties are Resonant (energy), Stabilizing (accuracy tolerance), Chronal (duration), Ethereal (efficiency), Volatile (strength and instability), Harmonic (equilibrium), Astral (displacement), and Vital (biological effects).

Each character will track quantities by ink type. Assignments should travel with the inscription, with a sigil-level default and optional overrides for strokes, connections, the boundary, and lens markings. Calculate consumption separately for each ink using normalized geometry. Physical ink color and elemental recognition glow serve separate purposes. Exact bonuses, rarity, pricing, acquisition, recovery, and the cost of erased or failed inscriptions require approval.

### Stability and mishaps

Analyze the inscription as drawn. Reversed connections, changed stages, and valid alternative runes resolve naturally under the existing laws. A valid asymmetric or unregistered design is not a failure. Missing or malformed components should produce structural diagnostics separately from equilibrium. Stable, Imperfect, Unstable, and Rupture are proposed classifications. Thresholds and discharge consequences require an approved deterministic model before implementation.

## 21. Lectures

Lectures are a planned interactive teaching feature.

The Game Master may construct inscriptions while players observe the drawing process.

The Game Master may choose whether to reveal:

- Rune identities.
- Spell names.
- Manifestation properties.
- Mathematical calculations.
- Intended outcomes.

Lectures may include prediction exercises, drawing challenges, and timed countermagic practice.

The long-term goal is synchronized inscription data rather than ordinary screen sharing.

## 22. Design Authority and Implementation Status

This document records the intended design of Euclidia.

It distinguishes established principles from proposed mechanics that require further development.

The app currently runs locally. Player builds and versioned magical library exports are the playtest distribution model. Role switching belongs to the local GM or developer copy. A shared database and live campaign sync remain future options.

Next work centers on staged effect propagation, more interaction examples and guides, and playtesting ink, Power, and area together. The planned local GM encounter screen will track students and active spells on a battlemap. Combat alternates enemy actions with a response window in which each player gets one chance to act. Timed drawing is a proposed response option alongside prepared casts.

If the implementation conflicts with this document:

1. Identify the discrepancy.
2. Determine whether the implementation reflects a more recent approved decision.
3. Discuss unresolved design choices with the project owner.
4. Update the implementation or documentation as appropriate.

Do not silently resolve substantial design discrepancies.

Euclidia is intended to remain an extensible system in which complex magical behavior emerges from consistent fundamental laws.

## Inscription materials and campaign records

GM Game Settings stores inscription profiles locally. Common Ink continues
the existing shared-unit pool for the local character. Other material
profiles can define available units and an optional experimental consumption
rate. Earthen Inscription is handled narratively by the GM. Historical profiles and casts remain readable.
Prepared copies retain their geometry, and GM-issued copies retain their
resource exemption. A cast records the selected material name, identifier,
unit, reliability, and amount consumed. Lab previews leave campaign time,
reserves, and Active Magic untouched.

The Witch's Dossier derives capabilities from available runes, proficiency
settings, reserves, and the character's spell history. Character advancement
uses knowledge and materials. Local clock controls continue to support
experimentation. Shared clock authority and inventory distribution require
campaign synchronization.

Private GM spell flags filter player recognition, player textbook
references, prepared-copy issuance, and ordinary library exports. Browser
storage remains device-local and accessible to someone with access to the
same browser profile.
## Research and discoveries

The interpreter reports established mathematical results and identifies unresolved Synthesis and Applications by stage and participant. An unresolved interaction leaves its independent manifestations available. A research proposal records the witch's hypothesis beside the submitted inscription, material, ink estimate, and mathematical snapshot. Saving a proposal spends no ink and grants no casting permission.

Players keep a local Research Journal and exchange proposal and review JSON files with the GM. A requested revision updates the written hypothesis under the same proposal ID. A different construction starts a new proposal. The GM's workshop keeps reviews, revision history, and private notes in its local SQLite database.

GM approval concerns one inscription's interpretation. Registration is a separate action. A registered discovery keeps its attribution and proposal reference, and the GM can publish it through the review. Shared responses contain player feedback and the reviewed interpretation. Private notes remain with the GM record. Published discoveries follow the existing active-spell and discovered-rune checks. An exported copy stays on its recipient's device until the recipient chooses to remove it.
