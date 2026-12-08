# Matter, Force, and ink audit

## Interpreter changes

- Nonzero Matter at nonpositive Spread occupies one natural hex. Positive
  Spread uses the general creation distribution. The signed quantity
  remains μ = κε and Spread still identifies material. Cubic volume and
  density are no longer used in interpretation or Theory.
- Compatible Matter Synthesis sums signed quantities and natural hex budgets.
  It retains the shared material and Spread. Current rules leave different
  material identities or incompatible placements independent.
- Matter impact Power is the magnitude of allocated, aperture-adjusted Force
  intensity. Bludgeoning classification, the distance coefficient, and other
  elemental impact rules remain in place. The old density multiplier and
  minimum impact threshold of four were removed.
- Movable weight still uses κ_F × |ι_F| at the established 1–20 slider range.
  The interpreter keeps travel independent of that limit. For example, a
  9-intensity allocation at κ_F = 1 displays 9 lb of movable weight, while
  the travel equation still gives 2.5 ft for 18 lb. Whether to gate propulsion
  by movable weight requires GM adjudication. No gate or gravity simulation
  was added.

## Casting ink

The defaults are Duration multiplier 20 (range 1–20) and Ink Cost Divisor
10 (range 1–100). Both use integer steps. The lens costs
κ_T × [log10(1 + N)]² using six-second rounds. C_final is the non-temporal
inscription and lens subtotal divided by D exactly once. The legacy
per-stop cost was replaced. Both sustained modes charge once, and clock
progress simply applies the previously paid manifestations. Prepared
inscriptions are priced at cast time with the current settings.

Repository history and the live storage format showed no older 100-fold
balance migration. Common Ink spent uses hundredths for storage, and the
existing division by 100 reads that encoding. The one-time browser migration
therefore scales pre-update reserves and ink-denominated histories by 1/10,
including the encoded spending. It handles an explicitly marked 100-based
source by multiplying by ten and never guesses from small values. Native
material quantities and history stay in their own units. Their consumption
rates are converted to the new ink denomination. Clearly ink-denominated
inventory is converted while container counts stay unchanged. The original
browser values are backed up before mutation.

## Preservation

Folder grouping uses recognized central elemental identity and tier. Only
the expansion state is written. Saved records and older organization metadata
are left in place, and unresolved drawings remain accessible under Needs
review. The SQLite database was backed up before implementation. The existing
five incomplete spells remain Water Jet, Charm Person, Cure Wounds, Mass Heal,
and Fire Bolt.
