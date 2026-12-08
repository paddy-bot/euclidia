export const MAX_MODIFIER_INSTANCES = 6;

export function modifierSaturation(counts: ReadonlyMap<string, number>) {
  const modifiers = [...counts].map(([type, count]) => ({
    type, count, excess: Math.max(0, count - MAX_MODIFIER_INSTANCES),
  }));
  const totalExcess = modifiers.reduce((total, modifier) => total + modifier.excess, 0);
  const status = totalExcess > 0 ? "oversaturated"
    : modifiers.some(modifier => modifier.count === MAX_MODIFIER_INSTANCES) ? "saturated"
      : "within-limit";
  return { status, modifiers, totalExcess };
}

export function saturationLabel(saturation: ReturnType<typeof modifierSaturation>) {
  const excesses = saturation.modifiers.filter(modifier => modifier.excess > 0)
    .map(({ type, count, excess }) => `${type}: ${count} recognized, ${excess} excess`);
  return `Oversaturated (${saturation.totalExcess} total excess). ${excesses.join(", ")}. Review this sigil.`;
}
