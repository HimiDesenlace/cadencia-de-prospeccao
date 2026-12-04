import { ModeToggle } from "./components/ModeToggle.tsx";
import { useMode } from "./components/useMode.ts";
import { SimpleView } from "./SimpleView.tsx";
import { FullView } from "./FullView.tsx";

export function App() {
  const [mode, setMode] = useMode("cadencia-de-prospeccao");
  const toggle = <ModeToggle mode={mode} onChange={setMode} />;
  return mode === "simplificado" ? <SimpleView toggle={toggle} /> : <FullView toggle={toggle} />;
}
