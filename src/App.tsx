import { useState } from "react";
import { ModeToggle, useMode, MODE_LABEL, toggleMode, AppBar, ShortcutsDialog, Tour, useHandoff, useToast, useShortcuts, useTheme, useTour, validateLeadParaCadencia } from "kit-ui-portfolio";
import { SimpleView } from "./SimpleView.tsx";
import { FullView } from "./FullView.tsx";
import { TOUR_STEPS, VIEW_SHORTCUTS } from "./appMeta.ts";

const APP = "cadencia-de-prospeccao";

export function App() {
  // Lead vindo do qualificador (#importar=): abre no modo completo, onde se escolhe a cadência.
  const incoming = useHandoff({ para: APP, tipo: "lead" }, validateLeadParaCadencia);
  const [mode, setMode] = useMode(APP, incoming.result ? "completo" : undefined);
  const { theme, toggle: toggleTheme } = useTheme();
  const [help, setHelp] = useState(false);
  const tour = useTour(APP, TOUR_STEPS.length);
  const notify = useToast();

  const changeMode = (m: typeof mode) => {
    setMode(m);
    notify(`Modo ${MODE_LABEL[m].toLowerCase()}`, "info");
  };
  const global = [
    { key: "m", label: "Alternar Simplificado / Completo", run: () => changeMode(toggleMode(mode)) },
    { key: "t", label: "Alternar tema claro / escuro", run: toggleTheme },
    { key: "?", label: "Abrir esta ajuda", run: () => setHelp(true) },
  ];
  useShortcuts(global);

  return (
    <>
      <AppBar name="Cadência de Prospecção" mark="CP" theme={theme} onTheme={toggleTheme} onHelp={() => setHelp(true)}>
        <ModeToggle mode={mode} onChange={changeMode} />
      </AppBar>
      {mode === "simplificado" ? <SimpleView toggle={null} /> : <FullView toggle={null} incoming={incoming.result} onIncomingDone={incoming.done} />}
      <ShortcutsDialog open={help} onClose={() => setHelp(false)} items={[...global, ...VIEW_SHORTCUTS]} onTour={tour.restart} />
      <Tour steps={TOUR_STEPS} state={tour.state} onNext={tour.next} onBack={tour.back} onClose={tour.close} />
    </>
  );
}
