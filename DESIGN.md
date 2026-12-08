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

There are eight fundamental elements.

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

Fire begins at intensity 5 and Intense Fire begins at 32. Cold mirrors those thresholds, with Freezing at ?5 and Frigid at ?32. Five Amplify reach Fire at neutral spread. Six Amplify and six Condense give 6 Energy multiplied by six, reaching 36 Intensity. Combining matching Heat sigils adds both Energy and Spread before applying the threshold.

### Water

Governs the creation and manipulation of water.

Water uses the shared signed Energy rule. Water volume in gallons equals Energy magnitude squared times Water's output constant (k) in Game Settings. The sign of Energy determines whether those gallons are created or removed. The default k is 1. Water alone deals no damage. When Force drives a water jet, Force intensity determines its bludgeoning Power.

At the default k, one net Attenuate removes up to 1 gallon of available moisture, a bare sigil creates no water, and six net Amplify creates 36 gallons. Spread preserves volume. At Spread 0, Water covers the origin hex. Each positive Spread adds one ring. Negative Spread reduces coverage to a single target, reached by touch at zero displacement. For a hex footprint, Water Intensity is signed gallons divided by the affected hex count. A targeted Water effect uses signed gallons as its reference Intensity and Condense multiplies that Intensity by the Condense magnitude. Six net Disperse distributes 36 gallons over 127 hexes for about 0.283 gallons per hex. Drying has no standalone damage rule. Water-producing interactions such as fog and jets require positive Water.

The Lab shows Water volume and hex coverage. Positive volume is labeled Create Water, negative volume is labeled Destroy Water, and zero volume is labeled No Water Effect. Concentration remains available internally for interactions independently of temperature and phase.

Water may interact with other elements to produce ice, steam, mist, fog, mud, and other manifestations. The thermal ratio is cumulative net Heat divided by gallons of water. Cooling reaches Chilled Water at -0.5, Ice at -1, and Deep Freeze at -8. Heating reaches Boiling Water at +5 and Superheated Steam at +8.

### Matter

Governs the creation and density of solid physical substances.

Matter replaces the former Earth element.

Matter supplies corporeal substance. Mass equals the square of the magnitude of Energy multiplied by the output constant, measured in pounds. Positive Energy creates Matter, negative Energy destroys up to that mass of available solid matter, and zero Energy has no effect.

Air, Water, and Matter are material elements. They use the same signed quadratic output and hex footprint rules. Air and Water report volume, and Matter reports mass. These elements have no standalone damage Power. Force supplies impact Power when it propels the material. Heat and Psychic can deal damage directly under their own rules. Ward uses Defensive Power.

Mass and volume determine material density. Matter uses the Water footprint: Spread 0 covers the origin hex, each positive Spread adds one ring, and negative Spread targets by touch at zero displacement. Pooled Matter at the same origin combines mass and uses the largest overlapping footprint.

Possible manifestations range from lightweight substances to extremely dense metallic materials.

Matter is not restricted to soil or stone.

Mass is an appropriate physical measurement, but material volume and density must remain conceptually distinct.

The relationship between mass, density, and volume is:

Mass = Density × Volume

The material body has a 1-cubic-foot reference volume. Net Condense divides that volume by one plus the net Condense count. With neutral spread or net Disperse, multiply the reference volume by the cube of the relative extent. Divide mass by material volume to get density. This body volume also applies to Point projectiles, whose casting footprint has no modeled volume.

For Force acting on Matter at Force intensity 4 or higher, multiply Force intensity by 2 times density divided by (density plus 1 lb/ft³). Neutral density gives a multiplier of 1. Round the multiplier up to the next 0.05, with a maximum of 2, before calculating Power. This does not modify Displacement, the spread of the casting footprint, or other elemental interaction ratios.

Matter may eventually combine with Water and Light to produce plant-related manifestations. The precise rules for biological creation remain undecided.

### Air

Governs airflow and wind.

Air output is measured in cubic feet. Positive Energy creates air and negative Energy removes up to that volume of existing air, potentially leaving a vacuum. A vacuum has no standalone damage rule. Spread changes coverage while preserving volume.

Possible manifestations include:

- Gentle airflow.
- Breeze.
- Wind.
- Gale.
- Storm.
- Hurricane-strength wind.

Air may transport or interact with other elemental manifestations.

### Light

Governs illumination, allowing the generation, concentration, dispersal, and suppression of light.

Amplification increases illumination.

Attenuation decreases illumination.

Sufficient attenuation reverses the manifestation, producing darkness by suppressing ambient illumination.

Light output is measured in lumens.

Darkness is not a separate fundamental element.

Light may interact with physical substances through reflection, refraction, and spectral dispersion.

### Force

Governs directed movement, pressure, and propulsion. Applying Force to another manifestation can move it or turn it into a directed jet, blast, or projectile.

### Ward

Governs barriers and interception. Ward Power equals positive Energy. Spread 0 covers the origin hex, +1 covers that hex and one ring (7 hexes), and +2 covers two rings (19 hexes). At Spread −1 or below, coverage becomes a single target. An undisplaced single-target Ward at zero aperture becomes a Mental Ward. Aperture selects the covered directions. The Manifestation diagram traces a continuous section of the outer hex perimeter.

### Psychic

Standalone Psychic uses the same signed Intensity formula and damage threshold as Heat. At a magnitude of 5 or more, either sign deals psychic damage equal to the Intensity magnitude, rounded for displayed Power.

Governs mental and perceptual manifestations.

Potential applications include:

- Mental damage.
- Mental protection.
- Visual illusions.
- Auditory illusions.
- Other sensory illusions.
- Emotional influence.
- Enchantment.

The detailed mechanics distinguishing charm, fear, sleep, and other mental effects remain undecided.

Psychic linked to Ward produces mental protection.

### Vitality

Vitality governs biological processes. Its default output constant is 2 per unit of Energy, and its default scale permits negative Energy. Positive energy contributes healing Power, while negative energy contributes necrotic Power. Regeneration, growth, and living creation need further design.

### Void

Void represents the geometry of space. A proposed spatial scale is d_effective = lambda * d_original, with neutral space at lambda = 1 and strictly positive contracted distances. The progression, teleportation, portals, and pocket dimensions remain design work.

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

### Energy, Area of Effect, and Intensity

Energy, Area of Effect, and Intensity are the three fundamental quantities for most elements. Heat is the reference element for this model.

- **Energy**: The elemental rune identifies the element and starts at 0 Energy. Each Amplify adds 1 and each Attenuate subtracts 1. One of each cancels to 0. Signed elements preserve the sign to distinguish effects such as heating and cooling. Positive-only elements stop at zero. Affinity multiplies Energy where applicable.
- **Spread**: The signed modifier count, Disperse minus Condense. It controls the spatial footprint independently of Energy.
- **Area of Effect**: The number of hexes covered. At zero or negative Spread, the readout shows 0 hexes and the default origin is the caster. For positive Spread, let `r = Spread − 1`. Coverage is `1 + 3r(r + 1)` hexes, starting at 1, 7, and 19 for one, two, and three net Disperse. A footprint can exist at zero Energy and has zero Intensity. Ward, Air, Water, and Matter start the same hex sequence at Spread 0.
- **Range**: The distance from the caster to the effect's origin, set by Displacement.
- **Intensity**: The amount of Energy distributed over the affected area. At the same Energy, a one-Disperse effect is more intense than a two-Disperse effect. The modifier count determines the change in Intensity independently of how many hexes the footprint occupies.
- **Combined sigils**: When sigils combine into one coherent manifestation, add their signed Energy and Spread before calculating the combined Intensity. Independent manifestations retain their own Energy, area, and Intensity. Pooling applies to connected sigils of the same element and origin in one stage. Mixed elements continue to use their interaction rules.

### Intensity formula

Let `S = Disperse minus Condense`. At neutral Spread, Intensity equals Energy. At negative Spread, multiply Energy by `|S|`. At positive Spread, divide the magnitude of Energy by `S`, subtract 1, floor the result at zero, and restore the original sign. This keeps zero Energy at zero Intensity and preserves the direction of signed effects.

For example, 6 Energy at Spread -6 gives Intensity 36, and at Spread +6 gives Intensity 0. Three Energy at Spread +2 gives Intensity 0.5 across seven hexes and rounds to 1 Power. Two compatible sigils with 3 Energy and +1 Spread each combine into 6 Energy and +2 Spread, for Intensity 2. Their hex footprints contribute one hex each.

The element constant in Game Settings converts Energy to elemental output for elements with a configurable output conversion. Air, Water, and Matter square Energy magnitude before applying their output constant. Compatible connected material sigils add signed Energy before converting to volume or mass and use the largest overlapping footprint. Affinity applies to Energy before calculating Intensity and output where affinity is supported. Aperture constrains the arrangement of affected hexes in a casting preview.

### Power

Power is the primary gameplay-facing measurement of magical effectiveness.

Power is derived from the relevant elemental manifestation and its intensity or capacity.

For elements that use the shared sigil Power rule, round the magnitude of signed Intensity to the nearest whole number. For example, Heat with −6 Energy and −6 Spread has −36 Intensity and 36 Cold Power. A resolved spell's offensive or defensive Power follows its combat rules.

Power should be displayed using practical gameplay values, while the engine retains mathematical precision.

Use tabletop spell examples as inspiration and derive Power from Euclidia?s magical laws.

### Standalone sigil review

Review each element in Element Scales, Sigil Analysis, and the casting preview before calibrating its linked interactions. Use the same comparison cases for each element: a bare rune, one Amplify, one Attenuate, net Condense, net Disperse, and a changed `k`. Include a combined casting when the element supplies different output or combat values after linking.

| Element | Implemented standalone rule |
|---|---|
| Heat | Signed Intensity determines the descriptor. Sigil Power is rounded Intensity magnitude. Fire and Cold damage start at absolute Intensity 5. |
| Water | Volume is `abs(Energy)² × k`, with a default `k` of 1. Positive Energy creates water and negative Energy destroys up to that volume. Spread changes coverage while preserving gallons. Water alone has no damage Power. Force-driven jets use Force Intensity for damage. |
| Ward | Power is `max(0, Energy)`. Each direction after the first costs one-sixth of original Power. Round defense to the nearest whole number and show covered hex faces. |

The remaining standalone reviews cover Matter, Air, Light, Force, Psychic, Void, and Vitality. For each one, settle the output and units, the role of Spread, the meaning of negative Energy if supported, and whether the sigil itself deals damage or supplies an effect for another element to use. Record the resulting rule in the element's section of this document.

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

The polar matrix contains:

- A central elemental region.
- An outer modifying region.
- Fixed vertices arranged in concentric rings.
- An encompassing circular boundary.

Elemental runes belong in the elemental region.

Modifying runes belong in the modifying region.

The Rune Registry determines a rune's category from the region containing its drawing vertices. A rune cannot use vertices from both regions. Recognition respects these same regions.

Rune orientation may vary through permitted rotations.

Reflection is not automatically equivalent to rotation.

Rune geometry is defined by the Game Master and must be preserved.

## 10. Spell Assembly

Player inscriptions allow up to five sigils and a configurable stage limit from one to three. Game Master inscriptions allow up to seven sigils and stage seven. A stage is the sequential interaction stage on a connection, with an unmarked connection resolving at stage one. These ceilings apply regardless of proficiency. An older or imported inscription outside the role limits can be retained for reference without becoming eligible for that role's casting.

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

The aperture lens selects the coverage in 30-degree steps. At 0?, the effect is centered on its origin. Disperse determines whether it covers surrounding hexes. From 30? through 330?, the preview fills the affected hex count starting with the closest hexes inside the aperture. At 360?, the preview includes all hexes within reach. Wards use their hex footprint to set the outer boundary. The diagram traces a continuous share of the exterior boundary, beginning forward and continuing clockwise. Each covered direction takes one-sixth of the perimeter. Only a full aperture covers all six directions. The Manifestation diagram stays visible at zero Spread and marks nonzero aperture around the effect's origin, including point effects.

### Gameplay Measurements

The engine retains exact dimensions internally.

Gameplay measurements should be presented using practical distances, typically rounded to increments appropriate for a tabletop grid.

Large manifestations may require larger measurement increments.

### Cohesive Manifestations

A connected group of sigils should produce one coherent manifestation whenever the elemental relationships justify it.

Contributing ingredients should not automatically appear as separate overlapping shapes.

For example, a prismatic light manifestation should display its rainbow cone rather than an additional blue cone representing the water used to produce it.

Independent manifestations may retain separate previews.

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
| Heat + Psychic | Thermal sensory illusion |
| Water + Matter | Damp material, mud, slurry |
| Water + Air | Humidity, mist, fog, spray |
| Water + Light | Refraction, optical effects |
| Water + Force | Directed water jet |
| Water + Ward | Water barrier |
| Water + Psychic | Illusory moisture |
| Matter + Air | Dust, airborne particles, sandstorm |
| Matter + Light | Illuminated or darkened material |
| Matter + Force | Propelled material |
| Matter + Ward | Reinforced barrier |
| Matter + Psychic | Tactile illusion |
| Air + Light | Atmospheric illumination or darkness |
| Air + Force | Pressure wave |
| Air + Ward | Wind barrier |
| Air + Psychic | Auditory illusion |
| Light + Force | Directed light |
| Light + Ward | Optical protection |
| Light + Psychic | Visual illusion |
| Ward + Psychic | Mental ward |

Interactions depend on direction, relative strength, geometry, and other relevant properties.

The Spell Creation Lab has a shared **Interactions** cheat sheet for players and the GM. It lists the combinations currently interpreted and identifies the thresholds or inputs that explain their results. Narration describes the computed effect. The Power, ink, targeting, and duration rules remain the mechanical authority. Calibrate each element?s constant against a bare sigil, a densely modified sigil, and representative combinations. Broader pooling and any changes to combat thresholds require playtesting.

For directed spells, the diagram shows the valid receiving sigils at the highest connection stage, using their normal rune colors and footprints. Each unpooled Ward that supplies defense also appears at its own origin, including a Ward that supplies Power through an outgoing connection. Independent groups have separate previews. A group with only undirected connections uses the participating sigils' footprints. Decorative spectral bands are deferred until they can be expressed as a general rule.

| Working interaction | Result and governing input |
|---|---|
| Matter + Water | The ratio of Water energy to combined Water and Matter energy determines dampness, saturation, mud, slurry, or muddy water. Mud begins at 30%, slurry at 65%, and muddy water at 90%. |
| Air + Water | Water intensity changes fog density. |
| Air + Matter | Matter intensity sets dust density. |
| Force → Water | Force intensity 3 begins bludgeoning Power; intensity 8 produces a pressurized jet. Water volume and travel are separate. |
| Force → Matter, Air, or Light | Force drives the target effect, with Power derived from the existing interaction thresholds. |
| Light, Air, Matter, Water, or Heat + Psychic | The companion sigil supplies the sensory modality. Thermal pain has its existing Power threshold. |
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

Displacement determines the travel distance.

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

A protective manifestation combining Psychic and Ward.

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

### Defensive Power

Protective manifestations possess defensive capacity.

Ward provides general-purpose magical defense. Linking Psychic to a Ward gives it mental protective properties.

Ward Power is positive Ward Energy after affinity. Zero aperture covers zero directions and retains full Power. The first 60 degrees cover one direction at full Power. Each additional 60-degree band covers another direction and subtracts one-sixth of the original Power. Round Defensive Power to the nearest whole number, with halves rounding up. For 9 Ward Power and two covered directions, subtract 9/6 to get 7.5, which rounds to 8. At 360 degrees all six directions are covered. A condensed single-target Ward at zero aperture and zero displacement is a Mental Ward on the caster. A directional Ward must intercept the incoming manifestation.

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
