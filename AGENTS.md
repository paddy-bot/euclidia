# Witchcraft — Development Instructions

## Project Overview

Witchcraft is a custom tabletop roleplaying magic system and companion web application inspired by Witch Hat Atelier.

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
- Treat DESIGN.md as the reference for intended game mechanics.
- Treat ROADMAP.md as planned functionality, not authorization to implement it.
- Report discrepancies between documentation and existing implementation before resolving them.

## User Interface and Visual Design

Witchcraft should feel like an elegant magical manuscript and practical arcane workshop, not a conventional administrative dashboard.

- Preserve the established typography, theme system, muted colors, gold accents, and subtle borders.
- Use existing theme variables instead of hardcoded interface colors.
- Maintain visual consistency across all pages.
- Avoid unnecessary headings, containers, buttons, and navigation layers.
- Prefer compact, intuitive interfaces.
- Use contextual controls that appear when hovering over or selecting an item.
- Prefer drag-and-drop organization where appropriate.
- Preserve independent scrolling within library