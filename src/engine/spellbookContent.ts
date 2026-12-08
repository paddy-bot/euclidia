import { fundamentalChapters } from "./fundamentalTextbook";

export const bookBlockTypes = ["heading", "paragraph", "equation", "rune", "spell", "quotation", "divider", "research", "illustration"] as const;
export type BookBlockType = typeof bookBlockTypes[number];

export const bookIllustrations = ["aperture", "specific-force", "water-phases", "runic-properties", "connections", "water-quantity", "continued-thermal", "water-spread", "synthesis", "duration", "stability", "equilibrium", "force-lifting", "creation-duration", "matter-synthesis", "temporal-cost", "spatial-influence", "temporal-influence"] as const;
export type BookIllustrationId = typeof bookIllustrations[number];
export const bookIllustrationTitles: Record<BookIllustrationId, string> = {
  "water-spread": "Water distribution", synthesis: "Signed Entropy synthesis", duration: "Temporal Lens and projected Entropy",
  "matter-synthesis": "Matter quantity and combined coverage", "temporal-cost": "Temporal Lens ink cost",
  "force-lifting": "Force and movable weight", "creation-duration": "Creation over time",
  stability: "Runic Saturation", equilibrium: "Geometric equilibrium",
  "runic-properties": "Runic Energy, Spread, and Intensity", connections: "Connection geometry",
  "water-quantity": "Creating and removing Water", "continued-thermal": "Progressive thermal Application",
  aperture: "Aperture geometry", "specific-force": "Force and material mass", "water-phases": "Water phase animation",
  "spatial-influence": "Spatial Intensity and distance",
  "temporal-influence": "Temporal Intensity and experienced time",
};

export type BookBlock = { id: string } & (
  | { type: "heading" | "paragraph" | "equation" | "quotation" | "research"; text: string }
  | { type: "rune" | "spell"; referenceId: string; text: string }
  | { type: "illustration"; illustration: BookIllustrationId; text: string }
  | { type: "divider" }
);

export type BookChapter = { id: string; title: string; blocks: BookBlock[] };
export const bookEmblems = ["circles", "triangle", "diamond"] as const;
export type BookEmblem = typeof bookEmblems[number];
export const defaultBookCover = { color: "#173b2d", emblem: "circles" } as const;

export type Spellbook = {
  id: string;
  name: string;
  lore: string;
  published: boolean;
  revision: number;
  entries: { spellId: string; lore: string }[];
  subtitle?: string;
  author?: string;
  volume?: number;
  cover?: { color: string; emblem: BookEmblem };
  chapters?: BookChapter[];
  edition?: "fundamental-laws" | "euclid-treatise" | "physical-manifestations" | "matter-and-ink" | "elemental-interpreter" | "fundamental-scholarship" | "ward-surface";
};

export function bookChapters(book: Spellbook): BookChapter[] {
  const chapters = book.chapters ?? [];
  if (!book.entries.length) return chapters;
  let id = "registered-inscriptions";
  while (chapters.some(chapter => chapter.id === id)) id += "-legacy";
  return [...chapters, {
    id, title: "Registered Inscriptions",
    blocks: book.entries.map(entry => ({
      id: entry.spellId, type: "spell", referenceId: entry.spellId, text: entry.lore,
    })),
  }];
}

export function bookReferences(book: Spellbook, type: "rune" | "spell") {
  return bookChapters(book).flatMap(chapter => chapter.blocks.flatMap(block =>
    block.type === type ? [block.referenceId] : []));
}

export function moveBookItem<T>(items: readonly T[], index: number, offset: -1 | 1): T[] {
  const next = [...items];
  const target = index + offset;
  if (index >= 0 && index < next.length && target >= 0 && target < next.length) {
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}

export function legacyIntroductoryBook(): Spellbook {
  return {
    id: "euclidia-textbook-geometric-alchemy-1",
    name: "The Elements of Geometric Alchemy",
    subtitle: "Volume I — Fundamental Laws and the Art of Inscription",
    author: "University Press",
    lore: "",
    volume: 1,
    cover: defaultBookCover,
    entries: [],
    chapters: [
      "The Nature of Magic", "The Fundamental Runes", "The Art of Modification", "The Four Classifications",
      "The Laws of Magical Energy", "The Creation of Substance", "The Geometry of Manifestation",
      "The Principle of Equilibrium", "The Limits of Inscription", "Elemental Synthesis", "Sequential Alchemy",
      "Practical Inscription",
    ].map((title, index) => ({ id: `chapter-${index + 1}`, title, blocks: [] })),
    published: true,
    revision: 0,
  };
}

export function introductoryBook(): Spellbook {
  return {
    id: legacyIntroductoryBook().id, name: "Fundamental Laws of Magic",
    subtitle: "Theory and the Art of Inscription", author: "Euclid",
    lore: "", volume: 1, cover: defaultBookCover, entries: [], chapters: fundamentalChapters(),
    published: true, revision: 0, edition: "ward-surface",
  };
}

export function vitalityTextbook(): Spellbook {
  return {
    id: "euclidia-on-the-nature-of-vitality", name: "On the Nature of Vitality", author: "Louis Pasteur",
    lore: "", published: false, revision: 0, entries: [], cover: { color: "#25463b", emblem: "circles" },
    chapters: [
      { id: "observations", title: "Observations on Biological Influence", blocks: [
        { id: "existing-material", type: "paragraph", text: "My subject is the alteration of biological material already present. In comparing two like specimens, leave one without an inscription and record the initial condition of both. An alteration in the treated specimen supplies evidence of influence. The inscription supplies no organism of its own." },
        { id: "signed-results", type: "paragraph", text: "Keep the specimen, duration, and boundary of the inscription comparable. A positive result permits restoration, growth, or regeneration, including treatment of an ailment. Negative influence permits deterioration, withering, disease, or blight. Record what was observed before assigning a purpose to the inscription." },
      ] },
      { id: "measurement", title: "A Controlled Comparison of Intensity", blocks: [
        { id: "intrinsic", type: "paragraph", text: "Life is a Primordial Great Rune of Influence with intrinsic Energy three. Record signed Energy, Spread, and the adjusted Intensity separately. A neutral Intensity produces no biological influence." },
        { id: "equation", type: "equation", text: String.raw`\Pi=\kappa_L|\iota_\theta|` },
        { id: "comparison", type: "paragraph", text: "For a comparison, hold Energy and the Life coefficient constant while changing Spread. Then repeat at the same Spread with Channeling and Focusing. Record the affected hexes and the measured Power together. The magnitude measures potential influence. The sign distinguishes restorative from offensive Power." },
      ] },
      { id: "duration", title: "Observations Over Time", blocks: [
        { id: "cadence", type: "paragraph", text: "An Instantaneous inscription acts once. A Persistent inscription sustains its influence on the same recipient and gives no basis for adding another measure of healing or injury each round. A Continuous inscription reapplies influence once per completed round. Record the Power per round and its potential total separately from observed effects. Both sustained modes pay ink at casting." },
        { id: "open-questions", type: "research", text: "A specimen showing repaired material or movement does not establish that its original life has returned. The conditions for disease, the restoration of missing limbs, reanimation, and resurrection remain subjects for inquiry." },
      ] },
    ],
  };
}

export function spatialTextbook(legacy = false): Spellbook {
  const original: Spellbook = {
    id: "euclidia-on-the-geometry-of-space", name: "On the Geometry of Space", author: "Albert Einstein",
    lore: "", published: false, revision: 0, entries: [], cover: { color: "#303654", emblem: "diamond" },
    chapters: [
      { id: "spatial-relationships", title: "Spatial Relationships", blocks: [
        { id: "distance", type: "paragraph", text: "Space is a Primordial Great Rune of Influence with intrinsic Energy three. A positive signed Intensity expands distance and a negative Intensity contracts it. The change in feet equals the configured Space coefficient multiplied by the resolved signed Intensity. The initial coefficient is five feet per Intensity." },
        { id: "equation", type: "equation", text: String.raw`\Delta d=\kappa_s\iota_\theta,\qquad d'=\max(0,d+\Delta d)` },
        { id: "force", type: "paragraph", text: "Force imparts motion to material and can depend on mass. Space alters the relationship between locations. The amount of alteration gives neither a casting range nor offensive Power." },
        { id: "distance-figure", type: "illustration", illustration: "spatial-influence", text: "Hold the coefficient fixed and compare contraction with expansion. Vary the starting distance to see where contraction reaches zero." },
      ] },
      { id: "composition-and-time", title: "Composition and Time", blocks: [
        { id: "composition", type: "paragraph", text: "In Synthesis, compatible signed Intensities add before the resulting distance is calculated. Opposing influences cancel in proportion to their magnitudes. Channeling redistributes the footprint at the same strength. Focusing concentrates the assembled influence once." },
        { id: "duration", type: "paragraph", text: "An Instantaneous change lasts momentarily. A Persistent inscription maintains one altered relationship for its duration. A Continuous inscription reapplies the alteration each round. Repetition can build up on the same relationship, but a contraction ends at zero distance. Both durations are paid for at casting." },
        { id: "experiment", type: "illustration", illustration: "spatial-influence", text: "Add a second sigil and compare signed Synthesis. Switch between Persistent and Continuous for the same number of rounds." },
      ] },
    ],
  };
  if (legacy) return original;
  return { ...original, chapters: original.chapters?.map(chapter => ({
    ...chapter, blocks: chapter.blocks.map(block => block.id === "distance" ? {
      id: block.id, type: "paragraph" as const,
      text: "Space defaults to intrinsic Energy minus three. Signed Intensity determines expansion or contraction. The exponential law defaults to a scale of fifteen feet and a growth coefficient of one third. At effective intensity minus six, distance decreases by up to forty-five feet. First resolve Synthesis, then multiply by the material affinity. For example, an original intensity of minus twelve and affinity 1.25 give effective intensity minus fifteen and contraction of up to 465 feet.",
    } : block.id === "equation" ? { id: block.id, type: "equation" as const,
      text: String.raw`\Delta d=\kappa_s\operatorname{sgn}(\iota)(2^{\lambda_s|\iota|}-1),\qquad d'=\max(0,d+\Delta d)`,
    } : block),
  })) };
}

export function temporalTextbook(): Spellbook {
  return {
    id: "euclidia-on-the-nature-of-time", name: "On the Nature of Time", author: "Albert Einstein",
    lore: "", published: false, revision: 0, entries: [], cover: { color: "#42465b", emblem: "circles" },
    chapters: [{ id: "temporal-rate", title: "Relative Temporal Rates", blocks: [
      { id: "equation", type: "equation", text: String.raw`\tau=2^{\lambda_t\iota},\qquad t_{\mathrm{experienced}}=t_{\mathrm{external}}\tau` },
      { id: "rate", type: "paragraph", text: "Time defaults to intrinsic Energy three and a growth coefficient of one third. At intensity three, time passes twice as quickly. At intensity minus three, it passes half as quickly. Opposing signed Intensities cancel before evaluation. Material affinity multiplies the resulting Intensity before the exponential is evaluated. A rate outside calculable precision cannot be read from the inscription." },
      { id: "duration", type: "paragraph", text: "A momentary alteration carries no assumed interval. Persistent Time holds one rate, and Continuous Time reapplies that rate without compounding it. The Temporal Lens uses external duration. Experienced time determines neither combat actions nor automatic biological effects." },
      { id: "experiment", type: "illustration", illustration: "temporal-influence", text: "Compare intensity three and minus three with an external interval of one round." },
    ] }],
  };
}

export function illustratedMagicBook(): Spellbook {
  const chapter = (id: string, title: string, contents: (string | { illustration: BookIllustrationId; text: string })[]): BookChapter => ({
    id, title, blocks: contents.map((item, index) => typeof item === "string"
      ? { id: `${id}-${index}`, type: "paragraph", text: item }
      : { id: `${id}-${index}`, type: "illustration", ...item }),
  });
  return {
    id: "euclidia-illustrations-of-magic", name: "Illustrations of Magic",
    subtitle: "Worked examples from the Lab", entries: [], published: true, revision: 0, lore: "",
    cover: { color: "#34455a", emblem: "diamond" },
    chapters: [
      chapter("runic", "Reading a Sigil", [
        "Amplify raises Energy and Attenuate lowers it. Disperse raises Spread and Condense lowers it. Heat with three Amplify and three Condense has Energy 3, Spread −3, and intensity 9.",
        { illustration: "runic-properties", text: "Change the modifier counts to see how the signed result is evaluated." },
      ]),
      chapter("space", "Connections and Aperture", [
        "Synthesis combines compatible effects. An Application directs an influence from the source to its recipient. A new connection starts as Synthesis. Click to advance through Application stages.",
        { illustration: "connections", text: "Advance the connection and watch the direction and stage marks." },
        "With 19 hexes available, area conservation keeps all 19. Radius conservation clips the footprint to its original radius. A 30° aperture traces a single row.",
        { illustration: "aperture", text: "" },
      ]),
      chapter("water", "Creating and Removing Water", [
        "Bare Water creates one gallon. Three Amplify create nine gallons. Three Attenuate can remove up to nine gallons. Spread changes where Water manifests, while the signed quantity remains the same.",
        { illustration: "water-quantity", text: "Compare the bare rune, amplification, and attenuation." },
      ]),
      chapter("movement", "Force, Mass, and Displacement", [
        "Displacement sets the origin. Force moves a manifestation from that origin. In the experimental model, allocated intensity 9 moves a 3 lb target 15 ft per application, or a 30 lb target 1.5 ft.",
        { illustration: "specific-force", text: "At zero duration, inspect a single application. Select a duration to inspect accumulated, experimental travel." },
      ]),
      chapter("time", "Persistence and Continuation", [
        "Clockwise Persistence maintains the manifestation for the chosen duration. Counterclockwise Continuation reapplies compatible influences. Zero duration resolves once.",
        "A Fire Bolt moves once. A sustained thermal projection moves again on each completed application and keeps its original Fire Power. A sustained Water Jet acts repeatedly on the same quantity of water.",
        "The initial experimental cadence is one application per six seconds. Additional ink costs and repeated damage remain unresolved.",
        { illustration: "water-phases", text: "Compare the phases of the same water as thermal influence changes." },
      ]),
      chapter("thermal", "Progressive Heating and Cooling", [
        "Each completed thermal Application adds its signed allocation to Water. Its phase fractions respond to the accumulated influence. Neither freezing nor vaporization creates additional Water or changes its mass in this model.",
        { illustration: "continued-thermal", text: "Change Heat and advance the application count. The figure uses the same resolved Application plan as Casting Preview and Active Magic." },
      ]),
    ],
  };
}
