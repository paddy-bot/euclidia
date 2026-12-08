# Matter calculation audit

Historical audit of the retired density and natural-coverage model. See [the current rules](MAGICAL_LAWS.md) and [the replacement audit](MATTER_FORCE_INK_AUDIT.md).

The existing model calculates map coverage, body volume, and impact separately. The values below use default Game Settings, no aperture adjustment, and one Force → Matter Application.

## Construction and natural footprint

Three Amplify and no Attenuate on Fundamental Matter give signed Energy ε = 0 + 3 − 0 = 3. The default Creation coefficient κ is 3 lb per Energy, supplied by `elementalConstant` in [elementalLaws.ts](src/engine/elementalLaws.ts) and configurable under Elemental Balance. Modified Matter yields μ = κε = 9 lb. Completely unmodified Fundamental Matter has a separate one-pound baseline. Explicit evaluated mass is |μ|. The property helper falls back to max(0, μ) if the effect has no stored mass.

Three Condense and no Disperse give σ = 0 − 3 = −3. `matterIdentity` indexes the material spectrum at σ + 6. The offset 6 maps spreads −6 through +6 onto the thirteen entries. Index 3 is Stone.

`naturalMatterCoverage` computes requested cells as ⌈|μ| × max(0, c)⌉. The Stone coefficient c defaults to **0.20 hex/lb** from the parallel coverage array in [materialAlchemy.ts](src/engine/materialAlchemy.ts), and can be overridden under Game Settings → Elemental Balance → Provisional balancing parameters. The actual budget is the smaller of the requested count and max(1, min(4096, floor(configured limit))). The configured limit defaults to **512**. The bounds **1** and **4096** and the use of ceiling and floor are implementation choices in that helper. Here ⌈9 × 0.20⌉ = ⌈1.8⌉ = **2 hexes**, below the cap. Zero quantity or unknown identity uses the existing general footprint path. [Evaluation](src/engine/evaluation.ts) passes the natural budget to [sigilFootprint.ts](src/engine/sigilFootprint.ts).

## Body volume and density

For net Condense n = max(0, −σ), `matterProperties` in [elementalLaws.ts](src/engine/elementalLaws.ts) uses V = 1/(1+n) when n > 0. Otherwise it uses V = (√A)³, where `relativeElementArea` supplies A = max(1, σ) for nonnegative Spread and A = 1/|σ| for negative Spread. The constants **1** and the square-root/cube rule are hardcoded legacy model choices. They represent a one-cubic-foot volume scale at neutral Spread and a conversion from a relative area to a modeled volume. This calculation uses neither the natural hex count nor a physical density for Stone.

For σ = −3, V = 1/(1+3) = **0.25 ft³**. Density D = mass/V when V > 0, and zero otherwise. Thus D = 9/0.25 = **36 lb/ft³**.

## Material impact Power

The resolver makes max(0, resolved Force intensity) available as transferable Power. It subtracts reservations, limits the allocation to available Power, and divides by the remaining outgoing edges. With one unspent outgoing Application at resolved Force intensity 9, the allocation is 9/1 = 9. One construction that produces this intensity is Fundamental Force with three Amplify and three Condense, where ε = 3, σ = −3, and ι = ε|σ| = 9 before any aperture adjustment. [manifestationState.ts](src/engine/manifestationState.ts)

The existing kinetic Matter branch contributes Bludgeoning Power only when allocated Power P ≥ **4**, a hardcoded combat threshold. `matterProperties` calculates raw multiplier R = 2/(1+1/D). The constants **1** and **2** normalize unit density to a multiplier of 1 and set the asymptotic ceiling at 2. The engine then calculates M = min(2, max(0, ceil(20R − 20 × Number.EPSILON)/20)). The hardcoded **20** gives an upward increment of **0.05**, and JavaScript's `Number.EPSILON` is the floating-point correction applied before the ceiling. The clamp bounds are **0** and **2**. The impact contribution is P × M, which is summed with other damage contributions when present. [elementalLaws.ts](src/engine/elementalLaws.ts), [combat.ts](src/engine/combat.ts)

At D = 36, R = 72/37 ≈ 1.945946. Upward quantization gives M = 39/20 = **1.95**. The raw combat result is **9 × 1.95 = 17.55 Bludgeoning Power**. Some Spell Creation summaries round the display to **18**. Force travel is a separate calculation, 5 × |9/9| = 5 ft with the default configurable distance coefficient of 5. Neither travel nor Displacement enters the impact formula. [SpellWorkshop.tsx](src/components/SpellWorkshop.tsx), [materialAlchemy.ts](src/engine/materialAlchemy.ts)

These values describe existing behavior. The equations and balance defaults are unchanged.
