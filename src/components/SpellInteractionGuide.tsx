import { useRef } from "react";

const interactions = [
  ["Heat or Cold → Water", "Warm water, steam, chilled water, or ice.", "Ice starts at 1 Cold per gallon. Add cooling delivered to the same Water sigil."],
  ["Heat or Cold → Matter", "Heated material, magma, or frozen material.", "Thermal energy relative to Matter determines the result."],
  ["Heat or Cold → Air", "Warming wind, firestorm, or freezing wind.", "Thermal energy relative to Air determines the result."],
  ["Heat + Light", "Radiant flame, cool light, or thermal darkness.", "Heat sign and Light output determine the result."],
  ["Matter + Water", "Damp material, mud, slurry, or muddy water.", "Water’s share of the combined energy sets the mixture. Mud begins at 30% and slurry at 65%."],
  ["Air + Water", "Humidity, mist, fog, dense fog, spray, or driving rain.", "Water intensity sets fog density. Wind at 30 mph or more produces spray or driving rain."],
  ["Air + Matter", "Airborne dust, a dust cloud, or a sandstorm.", "Wind speed and Matter intensity set the result. Sandstorm starts at 50 mph."],
  ["Light → Water", "Refracted Light. With ice, light becomes prismatic.", "Freeze Water in an earlier stage so Light acts on ice. Negative Light darkens the water."],
  ["Light + Matter", "Illuminated, glowing, or darkened material.", "Light directed into Matter can make it luminous. Reversing the link changes the interpretation."],
  ["Air + Light", "Atmospheric glow, luminous air, or darkened air.", "Light intensity and sign determine the result."],
  ["Force → Heat or Cold", "Directed flame, heat, or cooling.", "Displacement on Force controls travel. Heat intensity determines the thermal effect."],
  ["Force → Water", "Current, Water Jet, or Pressurized Jet.", "Force intensity 3 starts bludgeoning Power. At 8 it becomes a Pressurized Jet. Water volume is separate."],
  ["Force → Matter", "Moving material or a projectile.", "Bludgeoning Power starts at Force intensity 4. Matter density scales that Power from near 0 to 2 times its base value."],
  ["Force → Air", "Gust, pressure wave, or shockwave.", "Thunder Power starts at Force intensity 3. Shockwave starts at 8."],
  ["Force → Light", "Directed light or a focused beam.", "Force intensity 4 can produce radiant Power, limited by Light intensity."],
  ["Heat, Water, Matter, Air, or Light + Ward", "Thermal, Water, reinforced, Wind, or Optical Ward.", "Ward supplies defensive Power. These combinations describe what the barrier carries."],
  ["Psychic + Ward", "Mental ward.", "The Ward’s Power reduces intercepted mental effects."],
  ["Light, Air, or Matter + Psychic", "Visual, auditory, or tactile illusion.", "The element supplies the kind of sensation. These combinations give no automatic damage."],
  ["Water + Psychic", "Illusory moisture or immersion.", "Water intensity 3 starts the sensation of immersion."],
  ["Heat or Cold + Psychic", "Illusory temperature or pain.", "Psychic Power applies when the absolute thermal intensity reaches 5."],
  ["Water and Light → Matter", "Vegetation.", "The interpreter recognizes the combination. Growth and creature rules are still open."],
  ["Heat → Water, with Force driving the water", "Pressurized steam.", "Requires the superheated-steam threshold. Power is resolved by the existing thermal and Force rules."],
  ["Cold → Water, then Light → Water, then Water → Ward", "A refracting cloak or Prismatic Wall.", "A later Ward supplies the final footprint. The touch-range cloak and the wall each have recognition rules. Layer effects are still open."],
] as const;

export default function SpellInteractionGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>Interactions</button>
    <dialog ref={dialog} className="witch-confirm casting-help-dialog spell-interaction-guide" aria-label="Spell interaction cheat sheet">
      <button type="button" className="casting-help-close" aria-label="Close interaction cheat sheet"
        onClick={() => dialog.current?.close()}>&times;</button>
      <section className="short-help-content">
        <h2>Spell Interaction Cheat Sheet</h2>
        <p>An arrow points from the acting sigil to its target. Arrowheads set the stage. A plus sign marks an interaction that can be recognized from linked elements.</p>
        <table className="calculation-table">
          <thead><tr><th scope="col">Sigils or sequence</th><th scope="col">Possible result</th><th scope="col">What controls it</th></tr></thead>
          <tbody>{interactions.map(([sigils, results, rule]) =>
            <tr key={sigils}><th scope="row">{sigils}</th><td>{results}</td><td>{rule}</td></tr>)}</tbody>
        </table>
      </section>
    </dialog>
  </>;
}
