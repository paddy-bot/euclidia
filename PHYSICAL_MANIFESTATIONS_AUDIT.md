# Elemental coefficients and physical manifestations

## Coefficient audit

| Element | Existing or approved use | Treatment |
| --- | --- | --- |
| Water | Signed gallons per Energy, with a separate one-gallon bare Fundamental baseline | Unchanged |
| Matter | Signed pounds per Energy, with a separate one-pound bare Fundamental baseline. Spread selects material identity and distribution. | Unchanged |
| Air | Signed cubic feet per Energy, with a separate one-cubic-foot bare Fundamental baseline | Unchanged |
| Entropy | Scales generic signed output used in some interactions. Thermal intensity and damage use existing curves. | Provisional generic output, unchanged |
| Psychic | Scales generic signed output for some interaction checks. Standalone damage uses intensity and the established threshold. | Provisional generic output, unchanged |
| Light | Scales signed output. One output unit maps to 100 lumens in the current model. | Unchanged |
| Life | Scales restorative or necrotic Power per signed Energy | Unchanged |
| Space, Time | Scale generic signed output while manifestation equations remain undefined | Provisional, unchanged |
| Void and unclassified elements | Scale the generic signed output | Provisional, unchanged |
| Ward | Fixed engine coefficient of 1. Defense uses its own rules. | Existing fixed value, no slider |

The Force output coefficient previously multiplied a generic signed Energy
field. Force intensity and allocation were already calculated independently,
but some eligibility and descriptive branches tested that generic field.
Force now keeps signed Energy in that field and uses the coefficient for
κ_F × |ι_F| only. This includes aperture-adjusted intensity and the distinct
shares of spent staged allocations. A legacy coefficient of zero still
gives zero lifting capacity. It no longer switches off propulsion driven by
otherwise valid Force intensity. Existing fractional or zero settings remain
until the GM moves the new integer slider. Propulsion still uses its own
distance coefficient. Material impact, body volume, density, and natural
footprint are unchanged.

## Creation and physical persistence

Water, Matter, and Air still use linear signed Creation and retain the bare
Fundamental exception. Instantaneous and Persistent Creation apply the
quantity once. Continuous Creation applies it once per completed six-second
round. Active Magic records the signed cumulative quantity and keeps created
physical results after expiration. Thermal and kinetic calculations continue
to use their established per-Application state and cadence. Physical
persistence records a quantity and a per-batch footprint. It does not merge
batches into a simulated three-dimensional object or adjudicate losses.
Historical cast records without the new Creation cadence retain their
original one-batch accounting.

Inscription surfaces, spatial orientation, natural flow or dispersal, gravity,
falling damage, and the restriction on reproducing the magical properties of
an inscription medium are GM-adjudicated. The authoritative world principles
are recorded in [MAGICAL_LAWS.md](MAGICAL_LAWS.md). Sustained directional
control and extra Continuous ink costs remain unresolved.

## Registry migration

The original Amplify and Disperse templates used the retired third modifier
ring. The canonical migration shifts each inward one ring and adjusts its
angular coordinate for grid parity. The shapes and rune IDs are unchanged.
The original strokes are archived in [legacy-modifier-templates.json](server/legacy-modifier-templates.json)
and original server records are backed up before replacement. Where the GM
already placed an equivalent template at another valid angle, the migration
preserves that geometry and rebases its bindings to that angle. Automatic
recovery tests current and archived rune definitions and accepts only a
complete, consistent set of identities.

All 17 saved GM sigils resolve in the existing database. Five of 13 spells
still need GM review: Water Jet, Charm Person, Cure Wounds, Mass Heal, and
Fire Bolt. They retain their original drawings and stay excluded from
player discovery until resolved.
