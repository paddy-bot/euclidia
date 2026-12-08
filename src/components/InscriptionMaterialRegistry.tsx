import InformationPopover from "./InformationPopover";
import { elementDisplayName } from "../engine/elementalLaws";
import { useState } from "react";
import { isArchivedInscriptionMaterial, loadInscriptionMaterials, materialAffinity, saveInscriptionMaterial, supportsPrimordial, type InscriptionMaterial } from "../engine/inscriptionMaterials";

const affinityGroups = [
  { name: "Fundamental", elements: ["heat", "force", "ward", "psychic", "light", "water", "matter", "air"] },
  { name: "Primordial", elements: ["vitality", "space", "time"] },
];

export default function InscriptionMaterialRegistry() {
  const [materials, setMaterials] = useState(loadInscriptionMaterials);
  const [draft, setDraft] = useState<InscriptionMaterial>();
  const [hexDraft, setHexDraft] = useState<string>();
  const [affinityReset, setAffinityReset] = useState(0);
  const [error, setError] = useState("");
  function edit(material: InscriptionMaterial) {
    setHexDraft(undefined);
    setDraft(material);
  }
  function save(material: InscriptionMaterial) {
    try {
      setMaterials(saveInscriptionMaterial(localStorage, material));
      setDraft(undefined);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The material profile could not be saved.");
    }
  }

  return <section className="dm-panel registry-editor">
    <h3>Inscription Materials</h3>
    <ul>{materials.filter(material => !isArchivedInscriptionMaterial(material)).map(material => <li key={material.id}>
      <span className="material-swatch" style={{ background: material.color }} />
      {material.name} · {material.reliability * 100}% reliability{!material.active && " · Inactive"}{" "}
      <button type="button" onClick={() => edit(material)}>Edit</button>
    </li>)}</ul>
    <button type="button" onClick={() => edit({
      id: crypto.randomUUID(), name: "", description: "", color: "#8d7961", reliability: 1,
      supportsPrimordial: false, consumption: { unitsPerInkUnit: 1 }, unit: "ink units", gmOnly: true, active: true,
    })}>New material</button>
    {draft && <form key={draft.id} onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      const affinities = { ...draft.affinities };
      for (const { elements } of affinityGroups) for (const element of elements) {
        const value = Number(fields.get(`affinity-${element}`));
        if (value === 1) delete affinities[element];
        else affinities[element] = value;
      }
      if (draft.name.trim()) save({ ...draft, name: draft.name.trim(), affinities });
    }}>
      <fieldset className="rune-editor-fields"><legend>Identity</legend>
      <label>Name<input required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
      <label>Description<textarea value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
      <div className="material-color-controls"><label>Color<input type="color" value={draft.color} onChange={event => {
        setHexDraft(undefined);
        setDraft({ ...draft, color: event.target.value });
      }} /></label>
      <label>Hex color<input type="text" value={hexDraft ?? draft.color} required pattern="#?[0-9a-fA-F]{6}"
        placeholder="#8D7961" title="Enter six hexadecimal digits, with or without #."
        spellCheck={false} autoComplete="off" onChange={event => {
          const value = event.target.value;
          setHexDraft(value);
          if (/^#?[0-9a-f]{6}$/i.test(value)) setDraft({ ...draft, color: value.startsWith("#") ? value : `#${value}` });
        }} /></label></div>
      </fieldset>
      <fieldset className="rune-editor-fields"><legend>Reliability</legend>
      <label>Base reliability (%)<input type="number" required min={0} max={100} step="any" value={Number.isNaN(draft.reliability) ? "" : Number((draft.reliability * 100).toPrecision(15))}
        onChange={event => setDraft({ ...draft, reliability: event.target.valueAsNumber / 100 })} /></label>
      </fieldset>
      <fieldset className="rune-editor-fields"><legend>Stability</legend>
      {([
        ["circularCapacity", "Stable Sigil Capacity"], ["greaterCapacity", "Stable Great Rune Capacity"],
      ] as const).map(([field, label]) => <label key={field}>{label}
        <input type="number" min={0} step={1} value={draft[field] ?? ""}
          onChange={event => setDraft({ ...draft, [field]: event.target.value === "" ? undefined : event.target.valueAsNumber,
            ...(field === "greaterCapacity" ? { supportsGreat: undefined, supportsPrimordial: supportsPrimordial(draft) } : {}) })} />
      </label>)}
      <label className="registry-check"><input type="checkbox" checked={supportsPrimordial(draft)}
        onChange={event => setDraft({ ...draft, supportsPrimordial: event.target.checked })} />Primordial stability support</label>
      <InformationPopover label="About stability"><p>Stable capacity guides experimentation. Casting outside it requires GM adjudication.</p></InformationPopover>
      <details><summary>Legacy stability settings</summary>
        <label>Material runic threshold<input type="number" min={0} step={1} value={draft.runicThreshold ?? ""}
          onChange={event => setDraft({ ...draft, runicThreshold: event.target.value === "" ? undefined : event.target.valueAsNumber })} /></label>
        {draft.supportsGreat !== undefined && <label className="registry-check"><input type="checkbox" checked={draft.supportsGreat}
          onChange={event => setDraft({ ...draft, supportsGreat: event.target.checked, supportsPrimordial: supportsPrimordial(draft) })} />Legacy Enhanced stability override</label>}
      </details>
      </fieldset>
      <fieldset className="rune-editor-fields"><legend>Efficiency</legend>
        <label>Consumption multiplier<input type="number" step="any"
          value={draft.consumption?.unitsPerInkUnit ?? ""}
          placeholder="1"
          onChange={event => setDraft({ ...draft, consumption: event.target.value === "" ? undefined : { unitsPerInkUnit: event.target.valueAsNumber } })} /></label>
        <InformationPopover label="About efficiency"><p>A multiplier of 0.8 uses 80% of the base casting cost.</p></InformationPopover>
        <details><summary>Measurement unit</summary><label>Unit<input value={draft.unit} onChange={event => setDraft({ ...draft, unit: event.target.value })} /></label></details>
      </fieldset>
      <details><summary>Elemental Affinity</summary>
        <InformationPopover label="About material affinity"><p>Affinity scales signed Intensity after Synthesis. Water, Matter, and Air quantities still use Energy.</p></InformationPopover>
        {affinityGroups.map(group => <fieldset key={group.name} className="rune-editor-fields"><legend>{group.name}</legend>
          {group.elements.map(element => <label key={element}>{elementDisplayName(element)}
            <input type="number" name={`affinity-${element}`} min={.25} max={2} step="any" required
              defaultValue={materialAffinity(draft.affinities, element)} key={affinityReset} /></label>)}
        </fieldset>)}
        <button type="button" onClick={() => {
          setDraft({ ...draft, affinities: undefined });
          setAffinityReset(count => count + 1);
        }}>Reset all affinities to 1</button>
      </details>
      <fieldset className="rune-editor-fields"><legend>Availability</legend>
      {([["gmOnly", "GM only"], ["active", "Active"]] as const).map(([field, label]) =>
        <label className="registry-check" key={field}><input type="checkbox" checked={draft[field]} onChange={event => setDraft({ ...draft, [field]: event.target.checked })} />{label}</label>)}
      </fieldset>
      <button type="submit">Save material</button>{" "}
      <button type="button" onClick={() => setDraft(undefined)}>Cancel</button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
