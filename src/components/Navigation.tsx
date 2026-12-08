
export type Page = "player" | "dm";

export type Section = "character" | "lab" | "runes" | "registry" | "settings" | "book" | "library" | "research";

interface NavigationProps {
  page: Page;
  section: Section;
  allowGrimoire: boolean;
  onChange: (section: Section) => void;
}

export default function Navigation({
  page,
  section, allowGrimoire, onChange,
}: NavigationProps) {
  const tabs: {id:Section;label:string}[] = page !== "player" ? [
    {id:"lab",label:"Lab"},{id:"runes",label:"Rune Registry"},{id:"registry",label:"Spell Registry"},{id:"research",label:"Research Proposals"},{id:"library",label:"Library"},{id:"settings",label:"Game Settings"}
  ] : [{id:"character",label:"Character"},{id:"lab",label:"Lab"},{id:"research",label:"Research"},{id:"library",label:"Library"}, ...(allowGrimoire ? [{id:"book" as const,label:"Grimoire"}] : [])];

  return (
    <nav
      aria-label="Main navigation"
      style={{
        display: "flex",
        justifyContent: "center",
        gap: "12px",
        flexWrap: "wrap",
        marginTop: "24px",
        marginBottom: "12px",
      }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={section === tab.id}
          onClick={() => onChange(tab.id)}
          style={{
            background: "transparent",
            color:
              section === tab.id
                ? "var(--matrix-accent)"
                : "var(--text-secondary)",
            border: "none",
            borderBottom:
              section === tab.id
                ? "2px solid var(--matrix-accent)"
                : "2px solid transparent",
            padding: "10px 12px",
            fontSize: "0.95rem",
            letterSpacing: "0.05em",
          }}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
