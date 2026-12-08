import type { BookBlock, BookChapter, BookIllustrationId } from "./spellbookContent";

type Passage = string | { equation: string } | { illustration: BookIllustrationId; text: string };
const equation = (latex: string) => ({ equation: latex });
const figure = (illustration: BookIllustrationId, text = "") => ({ illustration, text });
function chapter(id: string, title: string, passages: Passage[]): BookChapter {
  return { id: `fundamental-${id}`, title, blocks: passages.map((entry, index): BookBlock => {
    const id = `passage-${index + 1}`;
    if (typeof entry === "string") return { id, type: "paragraph", text: entry };
    if ("equation" in entry) return { id, type: "equation", text: entry.equation };
    return { id, type: "illustration", ...entry };
  }) };
}

export function fundamentalChapters(treatise = true, physicalManifestations = true, matterAndInk = true, interpreter = true, scholarship = true, wardSurface = true): BookChapter[] {
  const chapters = [
    chapter("nature", "The Nature of Magic", [
      "An inscription is a geometric argument. A rune is a single sign. A sigil encloses an elemental rune with any modifiers that belong to it. A Casting Circle orders one or more sigils and gives their relationships a visible form. When examining magic, begin by asking what each sigil would do if drawn alone.",
      "Take Water as the first example. Draw its Fundamental rune alone, without a single modifier. Let μ mean the signed quantity of water, measured in gallons. This bare rune is a special case of Creation.",
      equation(String.raw`\mu=1\;\mathrm{gal}\quad\text{(bare Fundamental Water)}`),
      "That single gallon can be an effect in its own right or a recipient of an Application. Calling it the recipient does not change the amount. A later transformation must supply a reason for any property it changes.",
      figure("water-quantity", "Set Net Amplify and Spread to zero to reproduce the bare Water example."),
    ]),
    chapter("runes", "Fundamental and Great Runes", [
      "The elemental rune belongs in the inner region of a sigil. Modifiers occupy the surrounding grid. This geometric distinction tells us which signs are recognized as elements and which are instructions. It is independent of tier. Fundamental and Great describe the rune itself.",
      "A Great Rune may carry intrinsic Energy, denoted ν. A Fundamental Power rune such as Heat starts with ν equal to zero. Let α be the number of Amplify runes and β the number of Attenuate runes. Two Amplify on Fundamental Heat give signed Energy ε as follows.",
      equation(String.raw`\varepsilon=\nu+\alpha-\beta=0+2-0=2`),
      figure("runic-properties", "Set Heat to two Amplify. If Heat and its modifiers are known to this Library, their actual signs appear in the sigil."),
      "Great Rune geometry and intrinsic Energy are recorded individually. Neither a tier label nor an elaborate drawing supplies an unrecorded Energy value. Life, Space, and Time are Primordial Great Runes. Their classification does not grant a new manifestation law.",
    ]),
    chapter("energy", "The Law of Energy", [
      "Let ν be intrinsic Energy, α Amplify count, and β Attenuate count. The signed Energy ε records the balance. For Fundamental Water ν is zero. Its Creation coefficient κ converts the signed result into gallons after the bare-rune exception.",
      equation(String.raw`\varepsilon=\nu+\alpha-\beta,\qquad \mu=\kappa\varepsilon\quad\text{(modified Water)}`),
      "At κ = 3, Water with three Amplify and no Attenuate creates nine gallons. Three Attenuate and no Amplify can remove up to nine gallons of available water. If you draw three of each, the Energy cancels and the modified rune produces no water. The unmodified rune still produces one gallon.",
      equation(String.raw`3(0+3-0)=9,\qquad 3(0+0-3)=-9,\qquad 3(0+3-3)=0`),
      figure("water-quantity", "Use opposite modifier counts to compare addition and removal."),
      "Exercise. Draw Fundamental Water that creates six gallons, then explain what changes when each Amplify is exchanged for Attenuate.",
    ]),
    chapter("spread", "The Law of Spread", [
      "Spread concerns distribution. Let δ count Disperse and γ count Condense. Their difference, σ, is signed Spread. Keep Water's three Amplify fixed while changing the outer modifiers. Nine gallons remain nine gallons throughout.",
      equation(String.raw`\sigma=\delta-\gamma,\qquad \sigma=3-0=3\;\Longrightarrow\;37\text{ hexes for Water}`),
      "With no Spread modifiers those nine gallons occupy the local hex. Three Disperse distribute them across 37 hexes at the usual Water coefficient. Three Condense localize the same quantity to a point or touched target. Further condensation at that limit has no additional spatial effect. Do not divide by zero hexes to assign a concentration to a touch.",
      figure("water-spread", "Keep Net Amplify at three and move Spread from −3 to +3. Compare the actual footprint and quantity."),
      "Exercise. Find an inscription that keeps the nine gallons but moves between the local hex and a touched target. Record what remains constant.",
    ]),
    chapter("intensity", "The Law of Intensity", [
      "Heat offers a useful study of signed intensity. Let ε be signed Energy, σ Spread, and ι intensity. Condense increases the magnitude of intensity by the magnitude of negative Spread. Positive Spread divides Energy. Zero Spread leaves Energy as intensity.",
      equation(String.raw`\iota=\begin{cases}\varepsilon|\sigma|&\sigma<0\\\varepsilon&\sigma=0\\\varepsilon/\sigma&\sigma>0\end{cases}`),
      "Three Amplify and three Condense give Heat intensity 3 × 3 = 9. Three Disperse give 3 ÷ 3 = 1 instead. Exchanging Amplify for Attenuate gives −9 or −1, drawing heat away instead of supplying it. Thermal classification follows the evaluated intensity. This relationship does not calculate how many gallons Water creates.",
      figure("runic-properties", "Compare cold and warmth, then change distribution without changing the signed Energy."),
      "Exercise. With Heat at Energy −4, predict the intensity at Spread −2 and +2 before drawing either sigil.",
    ]),
    chapter("aperture", "Spatial Geometry and Aperture", [
      "A hex budget χ₀ counts the cells available before an aperture is applied. χθ is the count actually affected by aperture θ. In clockwise Area conservation, the available hex budget is retained. In counterclockwise Radius conservation, the original radius is retained and the aperture can exclude cells.",
      equation(String.raw`\zeta=\frac{\chi_0}{\chi_\theta},\qquad \rho=\frac{\mu}{\chi_\theta}\quad(\chi_\theta>0)`),
      "Here ζ is the aperture concentration coefficient and ρ is Water quantity per occupied hex. A 30° aperture is one forward row. A 60° aperture is a cone. Compare Water with nineteen available hexes. An area-conserving line reaches outward until it uses nineteen. A radius-conserving line from a radius of two keeps three cells, including the origin.",
      figure("aperture", "Compare 30° and 60° in both directions. Water's quantity does not change with the aperture."),
      "Exercise. Which orientation would you use to keep an effect from traveling beyond its original radius?",
    ]),
    chapter("connections", "Synthesis and Application", [
      "Compatible Synthesis combines like effects before evaluating their result. For Heat, add the signed intensities. With two equally condensed Heat sigils, one warming and one cooling, their opposing intensities may cancel.",
      equation(String.raw`\iota_{\mathrm{combined}}=\iota_1+\iota_2,\qquad 9+(-9)=0,\qquad 9+9=18`),
      figure("synthesis", "Adjust the signed Heat input on the second sigil to compare reinforcement and cancellation."),
      "An Application has a direction. Heat applied to Water alters thermal state. Force applied to Heat moves the manifestation while preserving its thermal Power. The number of chevrons marks the stage. A receiving effect can supply its transformed state to a later stage.",
      figure("connections", "Advance the same connection from Synthesis into Application. Observe that its original source and target determine the arrow direction."),
      "Exercise. Predict the result of combining Heat at +9 with Heat at −3. Then compare Synthesis with sending the stronger effect into Water.",
    ]),
    chapter("inheritance", "Conservation and Manifestation Inheritance", [
      "A receiving manifestation keeps its established properties except where the Application changes them. Heat acting on Water changes temperature and phase. It does not create a second supply of Water. A personal Ward that inherits compatible nonspatial properties keeps its personal coverage.",
      "Let q denote specific thermal influence, ιₐ the cumulative allocated thermal intensity, and μ the signed Water quantity. With a three-gallon body of Water and cumulative allocated cooling of −3, the specific influence is −1.",
      equation(String.raw`q=\frac{\iota_{\text{allocated}}}{|\mu|}=\frac{-3}{3}=-1`),
      figure("water-phases", "Observe the proportions of ice, liquid, and steam as thermal influence changes."),
      figure("continued-thermal", "Follow the Water through heating or cooling. Its quantity and mass remain constant while the phase proportions change."),
      "An undefined Application leaves its effects independent. A pleasing narrative interpretation alone cannot supply a spatial or mechanical rule.",
    ]),
    chapter("elements", "Elemental Manifestations", [
      "Force and Displacement address different questions. Displacement determines where the manifestation originates. Force determines how it travels from that origin. A projected Heat effect retains its original intensity and Power as it moves. For material targets, mass changes the movement.",
      "In the experimental model, let m be pounds of material, ιF the allocated Force intensity, and kF the distance coefficient. Specific Force is φ = ιF divided by mass. At the initial coefficient of five, intensity nine moves three pounds fifteen feet in one application. Changing the target to thirty pounds yields one and a half feet.",
      equation(String.raw`\phi=\frac{\iota_F}{m},\qquad d_1=k_F|\phi|,\qquad 5\left|\frac{9}{3}\right|=15\;\mathrm{ft}`),
      figure("specific-force", "Compare different material masses. For projected Heat, the established experimental model uses the allocated intensity directly."),
      "Exercise. Which change would make the target travel less without changing the Force sigil? Explain why this does not change where the manifestation originates.",
    ]),
    chapter("duration", "Duration and Temporal Behavior", [
      "A temporal inscription specifies a duration and a manner of acting. An empty Temporal Lens is instantaneous. Clockwise Persistence maintains the resolved state. Counterclockwise Continuation reapplies compatible influences at completed application periods. Neither description changes how much material a Water rune creates.",
      "Use rounds as the usual measure of acting time. A round is six seconds in the current experimental cadence. Let N count completed applications and let d₁ be travel per application. With fifteen feet per application, three completed rounds at the default cadence give forty-five feet of travel.",
      equation(String.raw`d_N=N d_1=3\times15=45\;\mathrm{ft}`),
      figure("duration", "Compare a single Force projection of Heat with Persistence and Continuation. In the sustained case, advance through the rounds to see the movement develop."),
      "Exercise. Compare three rounds of Persistent and Continuous projection. Explain why the moving thermal manifestation retains its original Fire Power. Recurring damage and additional ink expenditure remain unresolved.",
    ]),
    chapter("stability", "The Law of Stability", [
      "Stability asks how much an inscription can sustain. Runic Saturation concerns repeated modifiers. Circular Saturation concerns sigils. Greater Saturation concerns Great Runes. Compare each quantity with its relevant threshold. Reliability records the expected quality of a material. Its affinity changes Intensity after Synthesis, while its efficiency changes the amount used for the completed circle. The quantity produced by Water, Matter, and Air still follows Energy. Ask the GM to adjudicate any attempt beyond stable capacity.",
      "Let nt be the number of inscriptions of modifier type t. The established runic threshold is six. If a Water sigil has eight Amplify and three Disperse, the runic total excess is two. Its recognized counts and calculated quantity remain available for evaluation.",
      equation(String.raw`\xi=\sum_t\max(0,n_t-6)=\max(0,8-6)+\max(0,3-6)=2`),
      figure("stability", "Vary the Amplify count on Water and observe when the runic advisory appears."),
      "An advisory is a reason to examine the inscription. An automatic mishap or failure follows no established rule for excess saturation.",
    ]),
    chapter("equilibrium", "Geometric Equilibrium and Inscription", [
      "Equilibrium concerns the disposition of recognized modifier ink around the center. Compare opposite placements of the same Heat modifiers. The quantity and type of modifiers remain the same; their balance and symmetry can change the efficiency of the inscription.",
      "Let B be ink-weighted balance, S symmetry, and ω the equilibrium score. The established calculation weights balance more heavily. When both balance and symmetry are perfect, the score is one.",
      equation(String.raw`\omega=0.75B+0.25S=0.75(1)+0.25(1)=1`),
      figure("equilibrium", "Compare neighboring and opposing placements with the same two Amplify signs. Test the difference in equilibrium and ink cost in the Lab."),
      "Exercise. Rotate a balanced arrangement without breaking it. Observe which values remain unchanged, then move one modifier inward or away and compare the new ink cost.",
    ]),
  ];

  if (!treatise) return chapters;

  const sections: [number, string][][] = [
    [[0, "Definitions. Rune, sigil, and inscription"], [1, "Worked example. The bare Water rune"], [3, "Principle. Properties of the recipient"]],
    [[0, "Definitions. Form, position, and tier"], [1, "Worked example. Energy in Fundamental Heat"], [4, "Principle. Intrinsic Energy belongs to the rune"]],
    [[0, "Law. The signed balance of Energy"], [2, "Worked example. Creation, removal, and cancellation"]],
    [[0, "Law. The signed balance of Spread"], [2, "Proposition. Spread alone preserves Water quantity"]],
    [[0, "Law. The relation of Energy, Spread, and Intensity"], [2, "Worked example. Heating and cooling at equal Energy magnitudes"]],
    [[0, "Definitions. Area and Radius conservation"], [2, "Worked example. A nineteen-hex Water aperture"]],
    [[0, "Proposition. Signed Heat intensities add under Synthesis"], [3, "Principle. Application has a source and a recipient"]],
    [[0, "Principle. Inheritance follows the established Application"], [1, "Worked example. Specific cooling of Water"], [5, "Principle. Undefined effects remain independent"]],
    [[0, "Definitions. Force and Displacement"], [1, "Worked example. The effect of mass on movement"]],
    [[0, "Definitions. Instantaneous, Persistent, and Continuous inscriptions"], [1, "Worked example. Travel over three rounds"]],
    [[0, "Definitions. Runic, Circular, and Greater Saturation"], [1, "Worked example. Repeated Amplify on Water"], [4, "Principle. Saturation is advisory"]],
    [[0, "Principle. The disposition of modifier ink"], [1, "Worked example. Perfect balance and symmetry"]],
  ];

  const revisedProse: Record<string, Record<string, string>> = {
    "fundamental-nature": {
      "passage-1": "A rune is a single inscribed sign. A sigil is an elemental rune together with the modifiers enclosed about it. A Casting Circle is an inscription that orders one or more sigils and expresses their relations in geometry. In what follows, the effect of a sigil in isolation will serve as the basis for judging what a connection changes.",
    },
    "fundamental-spread": {
      "passage-3": "Consider nine gallons produced by Water with three Amplify. Without a Spread modifier, all nine gallons occupy the local hex. Three Disperse give thirty-seven occupied hexes at the usual Water coefficient. Three Condense confine the same quantity to a point or touched target. At that limit the hex count ceases to describe the contact, so quantity per hex is undefined. In each case the quantity follows from Energy alone.",
    },
    "fundamental-connections": {
      "passage-1": "Given two compatible Heat manifestations, the intensity of their Synthesis is the sum of their signed intensities. Thus equal intensities of contrary sign cancel, as neither contributes a net excess of warming or cooling. Equal intensities of the same sign reinforce.",
    },
    "fundamental-inheritance": {
      "passage-1": "A property of the recipient persists unless an established relation changes it. Heat applied to Water changes thermal state and may change phase. The Water retains its quantity. Likewise, a personal Ward retains its coverage when the property it inherits is nonspatial. A wider source footprint therefore supplies no grounds for widening the Ward.",
    },
    "fundamental-aperture": {
      "passage-3": "Let ζ denote the aperture concentration coefficient and ρ the quantity of Water per occupied hex. An aperture of 30° admits a single forward row, while 60° admits a cone. Suppose nineteen hexes are available within a radius of two. Under Area conservation the row extends until all nineteen hexes are placed. Under Radius conservation it ends at the original radius and occupies three hexes, including the origin.",
    },
  };

  const revised = chapters.map((entry, index) => {
    const headings = new Map(sections[index]);
    const blocks = entry.blocks.flatMap((block, position): BookBlock[] => {
      const text = headings.get(position);
      const prose = revisedProse[entry.id]?.[block.id];
      const content = prose && block.type === "paragraph" ? { ...block, text: prose } : block;
      return text ? [{ id: `section-${block.id}`, type: "heading", text }, content] : [content];
    });
    return { ...entry, blocks };
  });
  if (!physicalManifestations) return revised;

  const lesson: Record<string, BookBlock[]> = {
    "fundamental-energy": [
      { id: "creation-coefficients", type: "heading", text: "Principle. Energy sets the quantity of a created substance" },
      { id: "creation-coefficients-prose", type: "paragraph", text: "The coefficient κ measures gallons per Energy for Water, pounds per Energy for Matter, and cubic feet per Energy for Air. Signed quantity μ = κε uses Energy alone. Intensity accounts for Spread in Power effects such as Entropy. For Creation, Spread governs distribution, and for Matter it also selects material identity. The bare Fundamental Creation exception produces one unit." },
    ],
    "fundamental-elements": [
      { id: "lifting-capacity", type: "heading", text: "Law. Supported weight under Force" },
      { id: "lifting-capacity-prose", type: "paragraph", text: "Let ιF be the available or allocated intensity, and κF the supported pounds per unit of that intensity. Three Amplify and six Condense give Fundamental Force intensity 18. At κF = 10, that allocation can support 180 pounds. Propulsion uses its own distance coefficient." },
      { id: "lifting-capacity-equation", type: "equation", text: String.raw`W_{\max}=\kappa_F|\iota_F|=10\times18=180\;\mathrm{lb}` },
      { id: "lifting-capacity-plate", type: "illustration", illustration: "force-lifting", text: "Compare the support needed for an existing object, creature, or the caster." },
      { id: "physical-inscription", type: "paragraph", text: "An inscription may be drawn on parchment, stone, shoes, a broom, a wall, a weapon, or clothing. Declare the surface and its orientation for the GM to adjudicate. The drawn circle records the inscription. A circle beneath a witch's shoes can provide lift when its Force supports the load and is directed appropriately. Sustained directional control remains undecided." },
    ],
    "fundamental-duration": [
      { id: "physical-permanence", type: "heading", text: "Principle. Created substances persist" },
      { id: "physical-permanence-prose", type: "paragraph", text: "An Instantaneous inscription creates or removes the evaluated quantity once. A Persistent inscription also creates it once and maintains any applicable influence for the declared duration. A Continuous inscription repeats creation or removal once per completed round. Nine gallons per round yield twenty-seven gallons after three rounds, before any subsequent loss." },
      { id: "physical-permanence-plate", type: "illustration", illustration: "creation-duration", text: "Compare the quantity created by each temporal mode using the same Construction." },
      { id: "natural-behavior-prose", type: "paragraph", text: "The Temporal Lens governs magical activity. Created Water flows, unsupported Matter falls, and Air disperses by ordinary physical laws. Ordinary behavior resumes when sustained Force expires. The GM adjudicates falling damage at one Power per ten feet. Magic cannot reproduce the essential magical properties of its own inscription medium." },
    ],
  };
  const physical = revised.map(chapter => ({
    ...chapter,
    blocks: [
      ...chapter.blocks.map(block => {
        if (!("text" in block) || !block.text || block.type === "equation") return block;
        const text = block.text
          .replace("Neither description changes how much material a Water rune creates.", "Separate Creation from any ongoing influence when interpreting the duration.")
          .replace(/\bHeat\b/g, "Entropy").replace(/\bPersistence\b/g, "Persistent behavior")
          .replace(/\bContinuation\b/g, "Continuous behavior");
        return { ...block, text };
      }),
      ...(lesson[chapter.id] ?? []),
    ],
  }));
  if (!matterAndInk) return physical;

  const additions: Record<string, BookBlock[]> = {
    "fundamental-connections": [
      { id: "matter-synthesis-law", type: "heading", text: "Proposition. Synthesis of one material" },
      { id: "matter-synthesis-prose", type: "paragraph", text: "Compatible Matter sigils of one identity combine their signed quantities and natural footprints while keeping that identity and its Spread. At Spread −6, one amplified crystal sigil can produce eighteen pounds in one hex. Two sigils may each supply nine pounds, covering two hexes. Three may each supply six pounds, covering three." },
      { id: "matter-synthesis-plate", type: "illustration", illustration: "matter-synthesis", text: "Compare one, two, and three inscriptions at the same total Energy and shared Spread." },
    ],
    "fundamental-elements": [
      { id: "matter-impact-law", type: "heading", text: "Law. Allocated Force determines Matter impact Power" },
      { id: "matter-impact-equation", type: "equation", text: String.raw`\Pi=|\iota_F|=|9|=9` },
      { id: "matter-impact-prose", type: "paragraph", text: "An allocation of nine Force intensity gives nine Bludgeoning Power to a Matter impact at any mass. With the initial distance coefficient, three, nine, and eighteen pounds travel fifteen, five, and two and a half feet respectively. Each single stone inscription occupies one natural hex. The GM adjudicates the shape and the interaction with the world." },
    ],
    "fundamental-duration": [
      { id: "temporal-ink-law", type: "heading", text: "Law. Ink cost of a Temporal Lens" },
      { id: "temporal-ink-prose", type: "paragraph", text: "Let N count six-second rounds, κT denote the Duration multiplier, and D denote the Ink Cost Divisor. The same Temporal Lens equation applies in the Persistent and Continuous modes. The entire cost is paid when cast. With no duration the lens adds zero cost." },
      { id: "temporal-ink-equation", type: "equation", text: String.raw`C_T=\kappa_T[\log_{10}(1+N)]^2,\qquad C_{\mathrm{final}}=\frac{C_{\mathrm{inscription}}+C_T}{D}` },
      { id: "temporal-ink-plate", type: "illustration", illustration: "temporal-cost", text: "Compare the same duration in both modes, then increase the duration." },
    ],
  };
  const matterEdition = physical.map(chapter => ({
    ...chapter,
    blocks: [...chapter.blocks.map(block => {
      if (block.type !== "paragraph" && block.type !== "heading" && block.type !== "illustration") return block;
      return { ...block, text: block.text
        .replace("Supported weight under Force", "Movable weight under Force")
        .replace("the supported pounds per unit of that intensity", "the movable pounds per unit of that intensity")
        .replace("can support 180 pounds", "can move 180 pounds")
        .replace("Compare the support needed for an existing object, creature, or the caster.", "Compare the required weight for an object, creature, or the caster. Pushing, pulling, and lifting use the same calculation.")
        .replace("A circle beneath a witch's shoes can provide lift when its Force supports the load and is directed appropriately. Sustained directional control remains undecided.", "Sustained control, steering, and hovering are adjudicated at the table.")
        .replace("Recurring damage and additional ink expenditure remain unresolved.", "Repeated damage remains unresolved. Both modes pay ink once at casting.")
        .replace("Spread governs distribution, and for Matter it also selects material identity.", "Matter Spread selects material identity, with one natural hex at nonpositive Spread and general distribution at positive Spread.") };
    }), ...(additions[chapter.id] ?? [])],
  }));
  if (!interpreter) return matterEdition;

  const passages: Record<string, string> = {
    "fundamental-nature/passage-1": "An inscription is a geometric argument. The interpreter derives the manifestation from the runes, lenses, and staged connections. The witch declares the application, material form, direction, and sustained directional control. The GM adjudicates the declaration, including damage type and environmental consequences.",
    "fundamental-aperture/passage-3": "Channeling, or clockwise Area conservation, keeps the number of affected hexes by extending the footprint. Focusing, or counterclockwise Radius conservation, keeps the natural radius and increases concentration by ζ = χ₀/χθ. Apply this once to the recipient of a staged application. It does not increase the source allocation or change the quantity created.",
    "fundamental-duration/passage-1": "An empty Temporal Lens is Instantaneous and resolves once. Clockwise Persistent magic creates material once and maintains influence on the same manifestation. Sustained Force may advance it each completed round. Counterclockwise Continuous magic repeats the process, creating new material each round with the original per-application projectile range.",
    "fundamental-duration/passage-4": "Compare three rounds of Persistent and Continuous projection. Persistent travel accumulates for the same manifestation. Each Continuous application retains the original range. Both modes pay all ink at casting. Repeated damage is adjudicated at the table.",
    "fundamental-elements/matter-impact-prose": "An allocation of nine Force intensity gives nine base offensive Power to a Matter impact at any mass. With the initial distance coefficient, three, nine, and eighteen pounds travel fifteen, five, and two and a half feet respectively. Each single stone inscription occupies one natural hex. The witch declares the shape and the GM determines the applicable damage type.",
  };
  const interpreterEdition = matterEdition.map(chapter => ({
    ...chapter,
    blocks: [
      ...chapter.blocks.map(block => {
        const text = passages[`${chapter.id}/${block.id}`];
        return text && block.type === "paragraph" ? { ...block, text } : block;
      }),
      ...(chapter.id === "fundamental-elements" ? [
        { id: "signed-influence", type: "paragraph" as const, text: "Light and Psychic use signed Intensity. Light ranges from Magical Darkness through neutral illumination to Brilliant Light. Psychic ranges from Comfort, Affinity, and Charm to Enchantment with positive intensity, or Apprehension, Unease, Fear, and Terror with negative intensity. Neither standalone rune automatically imposes conditions or offensive Power." },
        { id: "air-creation", type: "paragraph" as const, text: "Fundamental Air has intrinsic Energy zero. Great Air has intrinsic Energy two. A bare Fundamental creates one cubic foot. Signed modified quantity equals the configured coefficient times Energy. Spread distributes or compresses Air. Force directs airflow, while its density and travel equations remain unresolved." },
      ] : []),
      ...(chapter.id === "fundamental-aperture" ? [
        { id: "ward-boundary-law", type: "paragraph" as const, text: "Ward uses positive Intensity as base Defensive Power. Negative Spread protects the mind without a physical boundary. Personal Ward encloses one hex and Spatial Ward follows the exterior of its natural footprint. Focusing multiplies defense by original boundary length divided by the protected length. Channeling reshapes the boundary while retaining length and base defense." },
      ] : []),
    ],
  }));
  if (!scholarship) return interpreterEdition;

  const fundamentalPassages: Record<string, string> = {
    "fundamental-runes/passage-1": "An elemental sign belongs in the inner region of a sigil. Its modifiers occupy the surrounding grid. Their geometry distinguishes the element from instructions that change its effect.",
    "fundamental-runes/passage-2": "Heat begins with zero Energy. Let α count Amplify signs and β count Attenuate signs. Two Amplify signs give the following signed Energy.",
    "fundamental-runes/passage-3": String.raw`\varepsilon=\alpha-\beta=2-0=2`,
    "fundamental-stability/passage-1": "Runic Saturation concerns repeated modifiers. Circular Saturation concerns the number of sigils in an inscription. Compare each count with its threshold. A material's reliability and capacity are separate properties. Its affinity multiplies signed Intensity after Synthesis. Its efficiency multiplies the amount of ink the completed circle uses. Water, Matter, and Air still follow Energy for quantity. The GM adjudicates attempts outside stable capacity.",
    "fundamental-elements/air-creation": "A bare Air rune creates one cubic foot. Modified signed quantity equals the configured coefficient times Energy. Spread distributes or compresses Air. Force directs airflow. Its density and travel equations remain unresolved.",
  };
  const fundamentals = interpreterEdition.map(chapter => ({
    ...chapter,
    title: chapter.id === "fundamental-runes" ? "Fundamental Runes" : chapter.title,
    blocks: chapter.blocks.filter(block => !(chapter.id === "fundamental-runes" && block.id === "passage-5"))
      .map(block => {
        const text = fundamentalPassages[`${chapter.id}/${block.id}`];
        if (text) return { ...block, text };
        if (block.type === "heading") return { ...block, text: block.text
          .replace("Runic, Circular, and Greater Saturation", "Runic and Circular Saturation") };
        return block;
      }),
  }));
  if (!wardSurface) return fundamentals;

  return fundamentals.map(chapter => chapter.id !== "fundamental-aperture" ? chapter : {
    ...chapter,
    blocks: chapter.blocks.flatMap((block): BookBlock[] => {
      if (block.id === "passage-4" && block.type === "illustration") {
        return [{ ...block, text: "For Ward, clear Focusing and compare 30°, 60°, and 360°. The line shows horizontal length from above. Compare its changing height and its constant surface area and Defensive Power." }];
      }
      if (block.id !== "ward-boundary-law") return [block];
      return [
        { id: block.id, type: "paragraph", text: "Ward takes positive Intensity as its base Defensive Power. Mental Ward has no physical boundary. An unchanneled Personal Ward follows the six sides of its hex. A Spatial Ward follows the exterior of its natural footprint. Focusing increases defense in the ratio of the natural boundary to the protected portion." },
        { id: "ward-channel-surface", type: "paragraph", text: "Channeling erects a straight barrier. Take its original boundary length L₀ in feet and a height H₀ of five feet. The product gives its surface area. Each thirty degrees of aperture adds five feet of height, and the length declines in the same ratio. The Defensive Power remains at its base value." },
        { id: "ward-channel-equation", type: "equation", text: String.raw`A=L_0H_0,\quad H=H_0\frac{\theta}{30^\circ},\quad L=\frac{A}{H},\quad\Pi=\Pi_0` },
      ];
    }),
  });
}
