import "./Tabs.css";
import type { EditorTab } from "../types";

interface TabsProps {
  value: EditorTab;
  onChange: (tab: EditorTab) => void;
}

const TABS: { id: EditorTab; label: string }[] = [
  { id: "blur", label: "Blur" },
  { id: "filters", label: "Filters" },
  { id: "color", label: "Color" },
  { id: "export", label: "Export" },
];

export function Tabs({ value, onChange }: TabsProps) {
  const idx = TABS.findIndex((t) => t.id === value);
  return (
    <div
      className="tabs"
      role="tablist"
      aria-label="Editor sections"
      style={{ ["--tabs-idx" as string]: idx }}
    >
      <span className="tabs__indicator" aria-hidden />
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          className={`tabs__btn${t.id === value ? " is-active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
