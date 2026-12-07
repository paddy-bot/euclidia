# Witchcraft — Magic System Design

## 1. Design Philosophy

Witchcraft is a geometric, rule-based magic system inspired by Witch Hat Atelier.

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

There are seven fundamental elements.

### Heat

Governs thermal energy, allowing the generation and removal of heat.

An unmodified Heat sigil produces a comfortable, neutral thermal manifestation.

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

### Water

Governs the creation and manipulation of water.

Water quantity is measured in gallons.

The intended amplification progression is:

| Amplify runes | Water generated before other applicable adjustments |
|---|---:|
| 0 | 1 gallon |
| 1 | 5 gallons |
| 2 | 10 gallons |
| 3 | 15 gallons |
| 4 | 20 gallons |
| 5 | 25 gallons |

Additional amplification continues this progression.

Water may interact with other elements to produce ice, steam, mist, fog, mud, and other manifestations.

### Matter

Governs the creation and density of solid physical substances.

Matter replaces the former Earth element.

An unmodified Matter sigil produces a baseline solid substance.

Amplification increases material density.

Attenuation decreases material density.

Possible manifestations range from lightweight substances to extremely dense metallic materials.

Matter is not restricted to soil or stone.

Mass is an appropriate physical measurement, but material volume and density must remain conceptually distinct.

The relationship between mass, density, and volume is:

Mass = Density × Volume

Specific material classifications and density thresholds require further refinement.

Matter may eventually combine with Water and Light to produce plant-related manifestations. The precise rules for biological creation remain undecided.

### Air

Governs airflow and wind.

Air manifestations are measured in miles per hour.

Amplification increases wind strength.

Attenuation decreases wind strength.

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

Governs magical force, protection, and directed movement.

An independent Force manifestation may produce a protective ward.

Force applied to another manifestation may propel or direct it.

Force should distinguish between:

- Defensive barriers.
- Directed movement.
- Physical pressure.
- Propulsion of another manifestation.

Force is not inherently offensive or defensive. Its function depends on its inscription and relationships with other sigils.

### Psychic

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

Psychic combined with Force may produce mental protection.

## 4. Modifying Runes

There are five fundamental modifying runes.

### Amplify

Increases the fundamental strength or quantity associated with an elemental rune.

Its specific meaning depends on the element:

- Heat: increases thermal energy.
- Water: increases water quantity.
- Matter: increases density.
- Air: increases wind strength.
- Light: increases illumination.
- Force: increases force strength.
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

Each Displacement rune contributes 10 feet.

The distinction between origin displacement and travel distance is important:

- Origin displacement determines where a manifestation begins.
- Travel distance determines how far a manifestation moves.

Force applied to another sigil may convert displacement into directed movement.

## 5. Mathematical Laws

### General Structure

The mathematical engine determines the properties of a manifestation from its inscription.

The intended general energy relationship is:

Effective Energy = Base Energy × Magical Affinity × Magical Equilibrium

The exact base-energy function depends on the element.

### Linear Progression

Where practical, adding another modifying rune should produce a predictable linear increase or decrease.

Players should be able to reason about the consequences of adding one more rune without relying on guesswork.

The older exponential amplification and dispersal models are not the preferred general progression model.

Exceptions may exist when mathematically or mechanically justified.

### Manifestation Size

The baseline manifestation radius or characteristic extent is 5 feet.

Each additional Disperse rune should increase the characteristic extent by 5 feet.

| Disperse runes | Characteristic extent |
|---|---:|
| 0 | 5 ft |
| 1 | 10 ft |
| 2 | 15 ft |
| 3 | 20 ft |
| 4 | 25 ft |
| 5 | 30 ft |

Condensation must allow manifestations smaller than the baseline without producing negative dimensions.

The current engine's sub-baseline condensation behavior should be documented and verified.

### Energy and Intensity

Energy represents the total magical strength available to a manifestation.

Intensity represents how concentrated that energy is.

The general relationship is:

Intensity = Energy / Relative Manifestation Area

For a circular reference region with baseline radius 5 feet:

Relative Area = (Radius / 5)²

Therefore:

Intensity = Energy / (Radius / 5)²

Increasing manifestation size without increasing energy reduces intensity.

Increasing concentration without increasing energy increases intensity.

Physical quantities such as total water generated must not automatically increase simply because the manifestation covers a larger region.

### Power

Power is the primary gameplay-facing measurement of magical effectiveness.

Power is derived from the relevant elemental manifestation and its intensity or capacity.

Power and total energy are not necessarily interchangeable.

Power should be displayed using practical gameplay values, while the engine retains mathematical precision.

Do not force Power to match the damage dice of an existing tabletop spell.

### Numerical Implementation Status

The mathematical engine has evolved during development.

Before changing numerical behavior, inspect the current implementation in evaluation.ts, elementalLaws.ts, equilibrium.ts, spellGeometry.ts, and combat.ts.

Document the actual current elemental coefficients, thresholds, condensation behavior, and rounding rules separately from intended future changes.

Do not restore superseded formulas merely because they appeared in an earlier version of the design.

## 6. Magical Equilibrium

The geometric arrangement of runes influences magical effectiveness.

Balanced and rotationally symmetric inscriptions should be rewarded.

Equilibrium considers properties such as:

- Distribution of modifying runes.
- Distance from the center.
- Positional balance.
- Rotational symmetry.
- Repetition of equivalent rune geometry.

An unmodified sigil has a neutral equilibrium multiplier.

A perfectly symmetric modified sigil may receive a multiplier of 2.

Imperfect arrangements may produce smaller bonuses or penalties.

Equilibrium should be calculated consistently and should not penalize an inscription merely because its entire orientation has changed.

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

Ink consumption is based on the total length of the inscribed geometry.

Ink costs include:

- Rune strokes.
- Sigil boundaries.
- Spell boundaries.
- Aperture markings.
- Temporal markings.
- Connections between sigils.

Guide vertices and decorative interface elements do not consume ink.

The general relationship is:

Total Ink Cost = Sum of Inscribed Lengths / Ink Unit Length

Circular boundaries contribute their circumference:

Circumference = 2πr

The calculation must use normalized or canonical drawing dimensions so that resizing the application or changing screen resolution does not alter ink consumption.

Embedding a sigil into a spell must not create an unintended resource exploit.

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

Recognition must respect these regions.

Rune orientation may vary through permitted rotations.

Reflection is not automatically equivalent to rotation.

Rune geometry is defined by the Game Master and must be preserved.

## 10. Spell Assembly

A spell may contain up to seven sigils, subject to configured player restrictions.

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

Spells support two geometric families.

### Radial

Radial manifestations include:

- Personal effects.
- Directed beams.
- Spherical sectors.
- Cones.
- Hemispheres.
- Spheres.

### Rectilinear

Rectilinear manifestations include:

- Directed square beams.
- Square pyramids.
- Rectangular prisms.
- Cubes.

Radial and rectilinear inscriptions retain an encompassing circular boundary.

Their manifestation shapes differ according to the selected geometric family.

### Aperture

Aperture controls the angular extent of a manifestation.

Available apertures range from 0° to 360° in increments of 30°.

Representative interpretations include:

| Aperture | Radial interpretation |
|---|---|
| 0° | Personal manifestation |
| 30° | Narrow directed manifestation |
| 60°–150° | Cone or spherical sector |
| 180° | Hemisphere |
| 210°–330° | Expanded spherical sector |
| 360° | Sphere |

The corresponding rectilinear shapes should follow consistent geometric relationships.

For radial spherical sectors, the solid angle is:

Ω = 2π(1 − cos(θ/2))

The corresponding sector volume is:

V = Ωr³/3

Where θ is the full aperture angle expressed in radians.

Beam geometry and rectilinear volume relationships should be verified against the current engine.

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
| Heat + Force | Directed thermal manifestation, thermal protection |
| Heat + Psychic | Thermal sensory illusion |
| Water + Matter | Damp material, mud, slurry |
| Water + Air | Humidity, mist, fog, spray |
| Water + Light | Refraction, optical effects |
| Water + Force | Water barrier, directed water jet |
| Water + Psychic | Illusory moisture |
| Matter + Air | Dust, airborne particles, sandstorm |
| Matter + Light | Illuminated or darkened material |
| Matter + Force | Reinforced or propelled material |
| Matter + Psychic | Tactile illusion |
| Air + Light | Atmospheric illumination or darkness |
| Air + Force | Wind barrier, pressure wave |
| Air + Psychic | Auditory illusion |
| Light + Force | Directed light, optical protection |
| Light + Psychic | Visual illusion |
| Force + Psychic | Mental ward |

Interactions depend on direction, relative strength, geometry, and other relevant properties.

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

A displaced spherical manifestation of fire.

The manifestation originates away from the caster and expands into a spherical region.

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

A directional protective Force manifestation.

### Mental Ward

A protective manifestation combining Psychic and Force.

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

Witchcraft does not rely on conventional Dungeons & Dragons saving throws.

Instead, magical combat emphasizes preparation, understanding, positioning, and counterplay.

### Offensive Power

Offensive manifestations possess Power derived from their relevant intensity or effectiveness.

Damage dice are determined during combat resolution.

The intended standard damage conversion is one d6 per remaining whole offensive Power, where appropriate for the manifestation.

Not every manifestation deals damage.

### Defensive Power

Protective manifestations possess defensive capacity.

Force is the primary general-purpose magical defense.

Psychic protection requires appropriate mental defensive properties.

A directional Force ward concentrates its defensive capacity.

The established relationship for a nonzero aperture is:

Defensive Capacity = Force Energy × (360° / Aperture)

Examples:

| Aperture | Defensive multiplier |
|---|---:|
| 360° | 1× |
| 180° | 2× |
| 90° | 4× |
| 60° | 6× |
| 30° | 12× |

A personal ward uses an appropriate baseline capacity.

Directional defenses must actually intercept an incoming manifestation to be effective.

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
- Force intercepting physical or elemental attacks.
- Mental wards opposing Psychic effects.

Compatibility and spatial overlap must be considered.

Equal numerical values alone do not guarantee cancellation.

### Perfect Cancellation

Exactly matching and neutralizing an incoming manifestation may deserve a gameplay reward.

The specific reward has not been determined.

## 17. Encounter Types

### Brawl

A Brawl emphasizes preparation and resource management.

Players enter encounters with previously prepared inscriptions.

They may cast offensive spells or respond using prepared defensive spells.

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

Progression should not depend exclusively on unlocking predetermined spells.

## 19. Player Grimoire

The Grimoire is the player's personal record of magical knowledge.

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

Spell preparation is a planned resource-management system.

Players prepare individual copies of inscriptions.

Preparation consumes ink according to inscription length.

Casting consumes the prepared copy.

Casting does not erase the player's knowledge of the spell.

Players should be able to prepare multiple copies of the same inscription.

The exact ink economy, recovery rules, and preparation limits remain undecided.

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

This document records the intended design of Witchcraft.

It distinguishes established principles from proposed mechanics that require further development.

The existing source code must be inspected to determine which features are currently implemented.

If the implementation conflicts with this document:

1. Identify the discrepancy.
2. Determine whether the implementation reflects a more recent approved decision.
3. Discuss unresolved design choices with the project owner.
4. Update the implementation or documentation as appropriate.

Do not silently resolve substantial design discrepancies.

Witchcraft is intended to remain an extensible system in which complex magical behavior emerges from consistent fundamental laws.