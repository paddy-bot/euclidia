const interactions = [
  ["Entropy or Cold → Water", "Warm water, steam, chilled water, or ice.", "Requires positive Water. Specific Thermal Influence (q) uses allocated signed intensity divided by gallons. Freezing starts at −0.2 and completes at −1 by default."],
  ["Entropy or Cold → Matter", "Heated material, magma, or frozen material.", "Allocated intensity per pound (q) is cumulative. A known material responds using its own threshold."],
  ["Entropy or Cold → Air", "Warming wind, firestorm, or freezing wind.", "Thermal influence per cubic foot is recorded for interpretation."],
  ["Entropy + Light", "Radiant flame, cool light, or thermal darkness.", "Entropy sign and Light output determine the result."],
  ["Matter + Water", "Damp material, mud, slurry, or muddy water.", "The current mixture ratio combines Water gallons and Matter pounds. This interaction is under review."],
  ["Air + Water", "Humidity, mist, fog, or dense fog.", "Water concentration sets the current fog descriptor."],
  ["Air + Matter", "Airborne dust or dust clouds.", "Matter concentration sets the current dust descriptor."],
  ["Light → Water", "Refracted Light. With ice, light becomes prismatic.", "Earlier cooling lets Light act on ice. The current resolver also allows same-stage cooling before refraction. Optical rules are under review."],
  ["Light + Matter", "Illuminated, glowing, or darkened material.", "Light directed into Matter can make it luminous. Reversing the link changes the interpretation."],
  ["Air + Light", "Atmospheric glow, luminous air, or darkened air.", "Light intensity and sign determine the result."],
  ["Force → Entropy or Cold", "Directed flame, heat, or cooling.", "Displacement on Force controls travel. The directed manifestation keeps its existing thermal state."],
  ["Force → Water", "Current, Water Jet, or Pressurized Jet.", "An allocated Force share of 3 starts offensive Power. At 8 it becomes a Pressurized Jet. Water volume is separate."],
  ["Cold → Water, then Force → Water", "Ice driven forward.", "Force carries the state the water has reached when the connection resolves. Freezing the water later changes the sequence."],
  ["Force → Matter", "Moving material or a projectile.", "At an allocated Force intensity magnitude of 4 or higher, offensive Power equals that magnitude. Mass affects travel. The witch declares the shape and application, and the GM adjudicates them."],
  ["Force → Air", "Directed airflow.", "Offensive Power starts at an allocated Force share of 3 and uses the final recipient’s aperture concentration. Air density and travel are unresolved."],
  ["Force → Light", "Directed light or a focused beam.", "An allocated Force share of 4 can produce offensive Power, limited by base Light intensity before focusing."],
  ["Ward", "Mental, Personal, or Spatial Ward.", "Positive Intensity sets base defense. Focusing trades protected boundary length for defense. A channeled barrier becomes taller and shorter as the aperture grows, preserving surface area and base defense."],
  ["Psychic ↔ Psychic", "Signed emotional influence.", "Compatible signed intensities add before classification. Illusions and other Psychic interactions remain open."],
  ["Water and Light → Matter", "Vegetation.", "The interpreter recognizes the combination. Growth and creature rules are still open."],
  ["Entropy → Water, with Force driving the water", "Pressurized steam.", "Requires the superheated-steam threshold. Power is resolved by the existing thermal and Force rules."],
  ["Cold → Water, then Light → Water, then Water → Ward", "A refracting cloak or Prismatic Wall.", "A later Ward supplies the final footprint. The touch-range cloak and the wall each have recognition rules. Layer effects are still open."],
] as const;

export default function SpellInteractionGuide() {
  return <section className="short-help-content spell-interaction-guide">
    <h2>Spell Interaction Cheat Sheet</h2>
    <p>An arrow points from the acting sigil to its target. Arrowheads set the stage. A plus sign marks an interaction that can be recognized from linked elements.</p>
    <table className="calculation-table">
          <thead><tr><th scope="col">Sigils or sequence</th><th scope="col">Possible result</th><th scope="col">What controls it</th></tr></thead>
          <tbody>{interactions.map(([sigils, results, rule]) =>
            <tr key={sigils}><th scope="row">{sigils}</th><td>{results}</td><td>{rule}</td></tr>)}</tbody>
    </table>
  </section>;
}
