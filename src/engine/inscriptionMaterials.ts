export type InscriptionMaterial = {
  id: string;
  name: string;
  description: string;
  color: string;
  reliability: number;
  affinities?: Record<string, number>;
  discovery?: { proposalId?: string; discoverers: string[]; date?: string };
  circularCapacity?: number;
  greaterCapacity?: number;
  supportsGreat?: boolean;
  supportsPrimordial?: boolean;
  runicThreshold?: number;
  quantity?: number;
  unit: string;
  consumption?: { unitsPerInkUnit: number };
  gmOnly: boolean;
  active: boolean;
};

export const isArchivedInscriptionMaterial = (material: InscriptionMaterial) => material.id === "earthen-inscription";

export const COMMON_INK = "common-ink";
export const inscriptionMaterialsKey = "euclidia.inscription-materials.v1";
const initialMaterials: InscriptionMaterial[] = [
  ...[
    { id: COMMON_INK, name: "Common Ink", color: "#b6a06b", circularCapacity: 2, greaterCapacity: 0 },
    { id: "refined-ink", name: "Refined Ink", color: "#597b69", circularCapacity: 4, greaterCapacity: 0, consumption: { unitsPerInkUnit: .8 } },
    { id: "argent-ink", name: "Argent Ink", color: "#b2bccb", circularCapacity: 6, greaterCapacity: 2 },
    { id: "astral-ink", name: "Astral Ink", color: "#7852bd", circularCapacity: 8, greaterCapacity: 4, supportsPrimordial: true, affinities: { vitality: 1.25, space: 1.25, time: 1.25 } },
  ].map(material => ({ description: material.id === COMMON_INK ? "Ordinary magical ink." : "", reliability: 1,
    supportsPrimordial: false, unit: "ink units", consumption: { unitsPerInkUnit: 1 }, gmOnly: false, active: true, ...material })),
];

export const supportsEnhanced = (material: InscriptionMaterial) => material.supportsGreat ?? (material.greaterCapacity ?? 0) > 0;
export const supportsPrimordial = (material: InscriptionMaterial) => material.supportsPrimordial ?? material.supportsGreat ?? false;

export function materialAffinity(affinities: InscriptionMaterial["affinities"], element: string) {
  const value = affinities?.[element];
  return typeof value === "number" && Number.isFinite(value) && value >= .25 && value <= 2 ? value : 1;
}

function validConsumptionMultiplier(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function materialConsumption(baseCost: number, material: InscriptionMaterial | undefined) {
  const multiplier = material?.consumption?.unitsPerInkUnit;
  if (multiplier === undefined) return { multiplier: 1, total: baseCost };
  if (!validConsumptionMultiplier(multiplier)) throw new Error("Enter a finite consumption multiplier greater than zero.");
  return { multiplier, total: baseCost * multiplier };
}

type MaterialStorage = Pick<Storage, "getItem" | "setItem">;
const nonnegative = (value: number | undefined) => value === undefined || Number.isFinite(value) && value >= 0;
const count = (value: number | undefined) => value === undefined || Number.isSafeInteger(value) && value >= 0;

function validMaterial(material: InscriptionMaterial) {
  return !!material && typeof material.id === "string" && !!material.id &&
    typeof material.name === "string" && !!material.name.trim() &&
    typeof material.description === "string" && typeof material.unit === "string" &&
    typeof material.color === "string" && /^#[0-9a-f]{6}$/i.test(material.color) &&
    Number.isFinite(material.reliability) && material.reliability >= 0 && material.reliability <= 1 &&
    (material.supportsGreat === undefined || typeof material.supportsGreat === "boolean") &&
    (material.supportsPrimordial === undefined || typeof material.supportsPrimordial === "boolean") &&
    typeof material.gmOnly === "boolean" && typeof material.active === "boolean" &&
    (material.affinities === undefined || !!material.affinities && typeof material.affinities === "object" &&
      !Array.isArray(material.affinities) && Object.values(material.affinities).every(value => Number.isFinite(value) && value >= .25 && value <= 2)) &&
    count(material.circularCapacity) && count(material.greaterCapacity) && count(material.runicThreshold) &&
    nonnegative(material.quantity);
}

function normalizeLegacyConsumption(material: InscriptionMaterial): InscriptionMaterial {
  return validConsumptionMultiplier(material.consumption?.unitsPerInkUnit)
    ? material : { ...material, consumption: { unitsPerInkUnit: 1 } };
}

export function migrateMaterialConsumption(storage: MaterialStorage) {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.getItem(inscriptionMaterialsKey) ?? "null");
  } catch {
    return;
  }
  if (!Array.isArray(saved)) return;
  const migrated = saved.map(item => validMaterial(item) ? normalizeLegacyConsumption(item) : item);
  if (migrated.some((item, index) => item !== saved[index])) {
    storage.setItem(inscriptionMaterialsKey, JSON.stringify(migrated));
  }
}

export function saveInscriptionMaterial(storage: MaterialStorage, material: InscriptionMaterial) {
  if (isArchivedInscriptionMaterial(material)) throw new Error("This material is archived.");
  if (!validMaterial(material)) throw new Error("Check the material's name, reliability, and capacities.");
  const multiplier = material.consumption?.unitsPerInkUnit;
  if (multiplier !== undefined && !validConsumptionMultiplier(multiplier)) {
    throw new Error("Enter a finite consumption multiplier greater than zero.");
  }
  const next = [...loadInscriptionMaterials(storage).filter(item => item.id !== material.id), normalizeLegacyConsumption(material)];
  storage.setItem(inscriptionMaterialsKey, JSON.stringify(next));
  return next;
}

export function loadInscriptionMaterials(storage: Pick<Storage, "getItem"> = localStorage): InscriptionMaterial[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(inscriptionMaterialsKey) ?? "null");
    if (Array.isArray(saved)) {
      const profiles = saved.filter(validMaterial).map(normalizeLegacyConsumption);
      const names = new Set(profiles.map(material => material.name.trim().toLowerCase()));
      const byId = new Map(initialMaterials.filter(material => material.id === COMMON_INK || !names.has(material.name.toLowerCase()))
        .map(material => [material.id, material]));
      for (const item of profiles) byId.set(item.id, item);
      return [...byId.values()];
    }
  } catch {
    // The built-in material profiles are available when local storage is unavailable.
  }
  return initialMaterials;
}

type EvaluatedSigil = {
  id: string;
  greatRunes: { name: string; greatClass?: string }[];
  modifiers: { type: string; count: number }[];
};

export type MaterialDiagnostic = {
  category: "circular" | "greater" | "runic" | "incompatible" | "resources";
  message: string;
  sigilIds: string[];
  severity: "advisory" | "blocking";
};

export function materialDiagnostics(material: InscriptionMaterial, sigils: EvaluatedSigil[], cost: number, available?: number) {
  const diagnostics: MaterialDiagnostic[] = [];
  const great = sigils.flatMap(sigil => sigil.greatRunes.map(rune => ({ ...rune, sigilId: sigil.id })));
  const threshold = (category: MaterialDiagnostic["category"], label: string, count: number, limit: number | undefined, sigilIds: string[]) => {
    if (limit !== undefined && count > limit) diagnostics.push({ category, sigilIds, severity: "advisory",
      message: `Law of Stability · ${label} Saturation · ${count} inscriptions exceed ${material.name}'s stable threshold of ${limit} by ${count - limit}.` });
  };
  threshold("circular", "Circular", sigils.length, material.circularCapacity, sigils.map(sigil => sigil.id));
  threshold("greater", "Greater", great.length, material.greaterCapacity, [...new Set(great.map(rune => rune.sigilId))]);
  for (const rune of great) {
    if (!(rune.greatClass === "Primordial" ? supportsPrimordial(material) : supportsEnhanced(material))) {
      diagnostics.push({ category: "incompatible", severity: "advisory", sigilIds: [rune.sigilId],
        message: `${material.name} does not reliably sustain ${rune.name}.` });
    }
  }
  for (const sigil of sigils) {
    for (const modifier of sigil.modifiers) threshold("runic", `Runic (${modifier.type})`, modifier.count, material.runicThreshold, [sigil.id]);
  }
  if (available !== undefined && cost > 0 &&
      materialConsumption(cost, material).total > available + 1e-9) {
    diagnostics.push({ category: "resources", severity: "blocking", sigilIds: [],
      message: `${material.name} has insufficient reserves for the estimated cost.` });
  }
  return diagnostics;
}
