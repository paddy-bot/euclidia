# Euclidia — Development Instructions

## Project Overview

Euclidia is a custom tabletop roleplaying magic system and companion web application inspired by Witch Hat Atelier.

Magic is constructed through geometric inscriptions rather than selected from a predetermined list of abilities. Players learn fundamental runes, combine them into sigils, and assemble sigils into spells.

The application uses React, TypeScript, Vite, and a custom mathematical engine based on polar geometry.

## Core Development Principles

- Preserve existing functionality unless explicitly asked to change it.
- Inspect the relevant source files before implementing changes.
- Make incremental, focused improvements.
- Reuse existing components and mathematical functions whenever possible.
- Avoid duplicating functionality between Game Master and Player views.
- Keep mathematical logic separate from presentation.
- Do not introduce new dependencies without a meaningful reason.
- Do not implement speculative features without approval.
- Treat MAGICAL_LAWS.md as the authority for confirmed mathematical rules. Use DESIGN.md for other intended game mechanics.
- Obtain explicit approval before implementing proposed or unresolved mathematical rules.
- Treat ROADMAP.md as planned functionality, not authorization to implement it.
- Report discrepancies between documentation and existing implementation before resolving them.

## User Interface and Visual Design

Euclidia should feel like an elegant magical manuscript and practical arcane workshop, not a conventional administrative dashboard.

- Preserve the established typography, theme system, muted colors, gold accents, and subtle borders.
- Use existing theme variables instead of hardcoded interface colors.
- Maintain visual consistency across all pages.
- Avoid unnecessary headings, containers, buttons, and navigation layers.
- Prefer compact, intuitive interfaces.
- Use contextual controls that appear when hovering over or selecting an item.
- Prefer drag-and-drop organization where appropriate.
- Preserve independent scrolling within library

## Current development baseline

- Euclidia is distributed as a local GM workshop and a separate player build. Browser storage is device-local. Exchange versioned library JSON through the app and preserve identifiers and relationships on merge.
- Keep fixed rune recognition, symmetric casting layouts, and uniform arrowheads. Increase the available space by shrinking all placed sigils equally for a crowded layout. Geometry rendering must preserve arrows, stages, saved geometry, and existing mathematical laws.
- Use the final stage's valid receiving sigils for the Manifestation footprint and colors. Use registered names and authored descriptions as library metadata. Keep color and geometry independent of a spell's name.
- Extend descriptions from existing elemental outcomes and computed Power. Separate narrative interpretation from combat mechanics. Use D&D as inspiration for situations and effects while keeping Euclidia's Power, duration, range, and ink rules.
- Follow the confirmed elemental scaling rules in MAGICAL_LAWS.md and the approved implementation phases in CODEX_HANDOFF.md. Preserve the polar grid and recognize all drawn modifiers. After recognition, report per-modifier and total excess above six. Oversaturation is advisory and saved drawings remain accessible for revision. Keep constants configurable per element. Signed synthesis combines intensity before Power evaluation and preserves compatible material identity. Follow ELEMENTAL_LAWS.md for staged applications and provisional parameters.
- Use Fundamental and Great tiers alongside Element/Modifier recognition. Creation uses signed linear quantities and a one-unit exception for completely unmodified Fundamental Creation. Heat doubles Power at adjusted magnitude 30. Review Ward separately before changing its combat behavior.
- Use collapsed Calculations sections in the Lab for both players and GMs. Show the formulas directly in the Element Scales guide. Keep live calculations out of instant casting. Update the Lab's shared Interactions cheat sheet and DESIGN.md when an interaction or threshold changes.
- The player Character sheet tracks Health, Ink, Inventory, and Active Spells. Instant casts spend ink. Prepared casts consume one copy and also spend ink unless the copy was issued by the GM. Practice uses unlimited ink.

## Planned work

- Generalize staged resolution so each recipient can use the prior stage's output. Add regression examples for mixed stages, multiple recipients, and independent effects.
- Playtest Power and area scaling, ink recovery, and prepared versus timed response casting.
- Design a local GM battlemap and encounter flow. Enemy actions alternate with a player response window in which each player gets one chance to act before the enemies act again.
- Expand interactive teaching aids and player-facing guides as features stabilize.
