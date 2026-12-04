import { MODE_LABEL, VIEW_MODES, type ViewMode } from "../lib/mode.ts";

interface Props {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

/** Alternador visível entre o modo Simplificado e o Completo. */
export function ModeToggle({ mode, onChange }: Props) {
  return (
    <div className="mode-toggle" role="radiogroup" aria-label="Modo de exibição">
      {VIEW_MODES.map((m) => (
        <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "is-on" : ""} onClick={() => onChange(m)}>
          {MODE_LABEL[m]}
        </button>
      ))}
    </div>
  );
}
