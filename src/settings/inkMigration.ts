type InkStorage = Pick<Storage, "getItem" | "setItem">;

const migrationKey = "euclidia.inkUnits.v1";
const backupKey = "euclidia.inkUnits.backup.v1";
const game = "euclidia.game.v1";
const appearance = "euclidia.appearance.v1";
const prepared = "euclidia.preparedSpells.v1";
const character = "euclidia.character.v1";
const materials = "euclidia.inscription-materials.v1";
const keys = [game, appearance, prepared, character, materials] as const;

const inkUnit = (unit: unknown) => typeof unit === "string" && /^ink(?: units?)?$/i.test(unit.trim());
const inkItem = (name: unknown) => typeof name === "string" && /^(?:(?:common|magical) )?ink(?: units?)?$/i.test(name.trim());

export const isInkInventoryItem = (item: { name?: unknown; unit?: unknown }) => inkUnit(item.unit) || inkItem(item.name);

export function migrateInkUnits(storage: InkStorage) {
  const marker = storage.getItem(migrationKey);
  if (marker === "10") return;
  // Only an explicit previous scale is used. Hundredths in inkSpent remain hundredths.
  const persisted = storage.getItem(backupKey);
  const previous = persisted ? JSON.parse(persisted) as { sourceScale: number; snapshots: Record<string, string | null> } : undefined;
  const sourceScale = previous?.sourceScale ?? (marker === "100" ? 100 : 1);
  const factor = sourceScale / 10;
  const snapshots = previous ? previous.snapshots
    : Object.fromEntries(keys.map(key => [key, storage.getItem(key)]));
  const profiles = JSON.parse(snapshots[materials] ?? "[]");
  const materialById = new Map<string, { unit?: string }>(Array.isArray(profiles) ? profiles.map(item => [item.id, item]) : []);
  const scaled = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value * factor : value;
  const isInk = (material?: { id?: string; unit?: string }) =>
    !material || material.id === "common-ink" || inkUnit(material.unit);

  const changes = keys.flatMap(key => {
    const raw = snapshots[key];
    if (raw === null || raw === undefined) return [];
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object") return [];
    if (key === game || key === appearance) {
      if ("maxInk" in value) value.maxInk = scaled(value.maxInk);
    } else if (key === character) {
      for (const item of value.inventory ?? []) {
        if (isInkInventoryItem(item)) item.quantity = scaled(item.quantity);
      }
    } else if (key === materials && Array.isArray(value)) {
      for (const profile of value) {
        if (isInk(profile)) {
          if ("quantity" in profile) profile.quantity = scaled(profile.quantity);
        } else if (typeof profile.consumption?.unitsPerInkUnit === "number") {
          profile.consumption.unitsPerInkUnit /= factor;
        }
      }
    } else if (key === prepared) {
      if ("inkSpent" in value) value.inkSpent = scaled(value.inkSpent);
      for (const copy of value.spells ?? []) if ("inkCost" in copy) copy.inkCost = scaled(copy.inkCost);
      for (const record of value.castHistory ?? []) if (isInk(record.material)) record.inkCost = scaled(record.inkCost);
      for (const instance of value.activeMagic ?? []) if (isInk(instance.material)) instance.inkSpent = scaled(instance.inkSpent);
      for (const [id, amount] of Object.entries(value.materialSpent ?? {})) {
        if (id === "common-ink" || inkUnit(materialById.get(id)?.unit)) value.materialSpent[id] = scaled(amount);
      }
    }
    return [[key, raw, JSON.stringify(value)] as const];
  });
  if (!persisted && changes.length) storage.setItem(backupKey, JSON.stringify({ sourceScale, snapshots }));
  for (const [key, before, after] of changes) {
    const current = storage.getItem(key);
    if (current === before && current !== after) storage.setItem(key, after);
  }
  storage.setItem(migrationKey, "10");
}
