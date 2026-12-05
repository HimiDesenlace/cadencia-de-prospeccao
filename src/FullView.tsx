import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CHANNEL_LABEL, type Channel } from "./lib/cadence.ts";
import {
  FULL_STATUS_LABEL, OUTCOME_LABEL, TEMPLATE_VARIABLES, addStep, buildFullAgenda, computeMetrics, findCadence, nextTouchFull,
  registerTouch, removeStep, renderTemplate, templateVars, touchesToCsv, undoLastFull, updateStep, validateFullCadence,
  DEFAULT_CADENCES, type Cadence, type FullAgendaItem, type FullEnrollment, type Outcome,
} from "./lib/cadenceFull.ts";
import { formatShort, todayIso } from "./lib/dates.ts";
import { FULL_KEY, parseFullState, type FullState } from "./lib/fullStorage.ts";
import { downloadText } from "./lib/download.ts";
import { demoFullState } from "./demoFull.ts";
import { BackupButtons, HandoffBanner, copyWithToast, useToast, useShortcuts, type HandoffResult, type LeadParaCadencia } from "kit-ui-portfolio";
import { INTERESTS, enrollmentForm } from "./lib/fromQualifier.ts";

type Tab = "agenda" | "cadencias" | "metricas";
const OUTCOMES: Outcome[] = ["sem_resposta", "respondeu", "agendou", "numero_errado"];
const CHANNELS = Object.keys(CHANNEL_LABEL) as Channel[];

function load(today: string): FullState {
  const demo = demoFullState(today);
  return parseFullState(localStorage.getItem(FULL_KEY), demo) ?? demo;
}

function Bar({ value }: { value: number }) {
  return <span className="rate"><i style={{ width: `${value}%` }} /></span>;
}

export function FullView({
  toggle,
  incoming = null,
  onIncomingDone = () => {},
}: {
  toggle: ReactNode;
  incoming?: HandoffResult<LeadParaCadencia> | null;
  onIncomingDone?: () => void;
}) {
  const today = todayIso();
  const [state, setState] = useState<FullState>(() => load(today));
  const [tab, setTab] = useState<Tab>("agenda");
  const [editId, setEditId] = useState(state.cadences[0]?.id ?? "");
  const [form, setForm] = useState({ leadName: "", company: "", interest: INTERESTS[0]!, cadenceId: state.cadences[0]?.id ?? "", startDate: today });
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => localStorage.setItem(FULL_KEY, JSON.stringify(state)), [state]);
  const notify = useToast();
  useShortcuts([
    { key: "1", label: "Agenda", run: () => setTab("agenda") },
    { key: "2", label: "Cadências", run: () => setTab("cadencias") },
    { key: "3", label: "Métricas", run: () => setTab("metricas") },
    { key: "n", label: "Novo lead", run: () => { setTab("agenda"); setTimeout(() => document.getElementById("fl-name")?.focus(), 0); } },
  ]);

  const { cadences, enrollments, settings } = state;
  const agenda = useMemo(() => buildFullAgenda(enrollments, cadences, today, settings), [enrollments, cadences, today, settings]);
  const metrics = useMemo(() => computeMetrics(enrollments, cadences), [enrollments, cadences]);
  const todo = [...agenda.atrasado, ...agenda.hoje];
  const editing = findCadence(cadences, editId) ?? cadences[0];
  const errors = editing ? validateFullCadence(editing) : [];

  const setEnrollments = (fn: (l: FullEnrollment[]) => FullEnrollment[]) => setState((s) => ({ ...s, enrollments: fn(s.enrollments) }));
  const updateLead = (id: string, fn: (e: FullEnrollment) => FullEnrollment) => setEnrollments((l) => l.map((e) => (e.id === id ? fn(e) : e)));
  const setCadence = (c: Cadence) => setState((s) => ({ ...s, cadences: s.cadences.map((x) => (x.id === c.id ? c : x)) }));

  function register(item: FullAgendaItem, outcome: Outcome) {
    updateLead(item.enrollment.id, (e) => registerTouch(e, item.cadence, today, outcome));
    notify(`${item.enrollment.leadName}: ${OUTCOME_LABEL[outcome].toLowerCase()} registrado.`, outcome === "numero_errado" ? "info" : "sucesso");
  }

  function copy(id: string, text: string) {
    void copyWithToast(text, notify, "Mensagem copiada. É só colar no WhatsApp ou no e-mail.").then((ok) => {
      if (ok) { setCopied(id); setTimeout(() => setCopied(null), 1500); }
    });
  }

  function addLead(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form.leadName.trim()) return notify("Informe o nome do lead.", "erro");
    notify(`${form.leadName.trim()} entrou na cadência.`);
    setEnrollments((l) => [...l, { id: crypto.randomUUID(), leadName: form.leadName.trim(), company: form.company.trim(), interest: form.interest, cadenceId: form.cadenceId, startDate: form.startDate, touches: [], status: "ativa", wrongContact: false }]);
    setForm({ ...form, leadName: "", company: "" });
  }

  function newCadence() {
    const c: Cadence = { id: crypto.randomUUID(), name: "Nova cadência", description: "", steps: [{ day: 1, channel: "whatsapp", title: "Primeiro contato", hint: "", template: "Oi, {nome}! Aqui é o {sdr}." }] };
    setState((s) => ({ ...s, cadences: [...s.cadences, c] }));
    setEditId(c.id);
  }

  return (
    <div className="page" id="conteudo" tabIndex={-1}>
      <header className="hero topline">
        <div>
          <p className="eyebrow">Rotina de SDR · cadência de prospecção · modo completo</p>
          <h1>Cadências, mensagens e resultados de cada toque</h1>
          <p className="lead">
            Quatro cadências editáveis (inbound, outbound, pós no-show e reativação), modelos de mensagem com variáveis,
            registro do resultado de cada toque e métricas de resposta por canal e por toque.
          </p>
        </div>
        {toggle}
      </header>

      <HandoffBanner
        result={incoming}
        acceptLabel="Preencher a inscrição"
        summary={(l) => (
          <>
            <b>{l.nome}</b>
            {l.empresa && ` · ${l.empresa}`} · lead {l.temperatura}
            {l.pontuacao !== null && ` (${l.pontuacao}/100)`}
            {l.interesse && ` · ${l.interesse}`}. Cadência sugerida pela temperatura; você pode trocar antes de adicionar.
          </>
        )}
        onAccept={(l) => {
          setTab("agenda");
          setForm(enrollmentForm(l, state.cadences.map((c) => c.id), today));
          onIncomingDone();
          notify(`${l.nome} pronto para entrar na cadência. Confira e clique em Adicionar.`, "info");
          window.setTimeout(() => document.getElementById("fl-name")?.scrollIntoView({ block: "center" }), 50);
        }}
        onDismiss={onIncomingDone}
      />

      <div className="settings card">
        <div className="tabs" role="tablist">
          {([["agenda", "Agenda do dia"], ["cadencias", "Cadências e mensagens"], ["metricas", "Métricas"]] as [Tab, string][]).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`tab ${tab === id ? "is-active" : ""}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <div className="actions">
          <label className="check"><input type="checkbox" checked={settings.skipWeekends} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, skipWeekends: e.target.checked } }))} /> Pular fim de semana</label>
          <label className="check">SDR <input className="sdr" value={settings.sdrName} onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, sdrName: e.target.value } }))} /></label>
          <button type="button" className="btn btn-small" onClick={() => { downloadText("toques-cadencia.csv", touchesToCsv(enrollments, cadences)); notify("CSV dos toques baixado."); }}>Exportar CSV</button>
          <BackupButtons app="cadencia-de-prospeccao" what="estado das cadências" data={state} validate={(d) => (d && typeof d === "object" ? parseFullState(JSON.stringify(d), demoFullState(today)) : null)} onRestore={setState} />
          <button type="button" className="btn btn-small" onClick={() => { setState(demoFullState(today)); notify("Exemplo recarregado.", "info"); }}>Recarregar exemplo</button>
        </div>
      </div>

      {tab === "agenda" && (
        <>
          <div className="stats stats-5">
            <div className="stat stat-late"><span>Atrasados</span><strong>{agenda.atrasado.length}</strong></div>
            <div className="stat stat-today"><span>Para hoje</span><strong>{agenda.hoje.length}</strong></div>
            <div className="stat"><span>Próximos dias</span><strong>{agenda.proximo.length}</strong></div>
            <div className="stat stat-ok"><span>Agendaram reunião</span><strong>{metrics.totals.scheduled}</strong></div>
            <div className="stat"><span>Taxa de resposta</span><strong>{metrics.totals.rate}%</strong></div>
          </div>
          <main className="grid">
            <section className="card">
              <div className="card-head"><h2>Para fazer hoje</h2><span className="hint">{todo.length} toques · registre o resultado de cada um</span></div>
              {todo.length === 0 ? <div className="ui-empty"><span className="ui-empty-icon" aria-hidden="true">✓</span><b>Tudo em dia.</b><span>Nenhum toque vencido ou para hoje.</span></div> : (
                <ul className="todo">
                  {todo.map((item) => {
                    const { enrollment: e, next, cadence } = item;
                    const msg = renderTemplate(next.step.template, templateVars(e, settings));
                    return (
                      <li key={e.id} className={next.state === "atrasado" ? "is-late" : "is-today"}>
                        <div>
                          <div className="who">
                            <b>{e.leadName}</b>{e.company && <span className="muted small">{e.company}</span>}
                            <span className="cad-badge">{cadence.name}</span>
                            <span className={`due due-${next.state}`}>{next.state === "atrasado" ? `atrasado ${next.daysLate} ${next.daysLate === 1 ? "dia" : "dias"}` : "hoje"}</span>
                            {e.wrongContact && <span className="due due-atrasado">contato a corrigir</span>}
                          </div>
                          <p className="what"><span className={`chan chan-${next.step.channel}`}>{CHANNEL_LABEL[next.step.channel]}</span> Toque {next.stepIndex + 1} de {cadence.steps.length}: <b>{next.step.title}</b></p>
                          {msg && <div className="msg"><pre>{msg}</pre><button type="button" className="btn btn-small" onClick={() => copy(e.id, msg)}>{copied === e.id ? "Copiado" : "Copiar"}</button></div>}
                          <div className="outcomes">
                            {OUTCOMES.map((o) => (
                              <button key={o} type="button" className={`btn btn-small out-${o}`} onClick={() => register(item, o)}>{OUTCOME_LABEL[o]}</button>
                            ))}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            <div className="side">
              <section className="card">
                <h2>Próximos toques</h2>
                {agenda.proximo.length === 0 ? <p className="empty">Nada agendado.</p> : (
                  <table className="table" style={{ marginTop: 8 }}><tbody>
                    {agenda.proximo.map((i) => (
                      <tr key={i.enrollment.id}>
                        <td><b>{i.enrollment.leadName}</b><div className="small muted">{i.cadence.name} · {i.next.step.title}</div></td>
                        <td><span className={`chan chan-${i.next.step.channel}`}>{CHANNEL_LABEL[i.next.step.channel]}</span></td>
                        <td className="muted">{formatShort(i.next.dueDate)}</td>
                      </tr>
                    ))}
                  </tbody></table>
                )}
              </section>
              <section className="card">
                <h2>Colocar lead numa cadência</h2>
                <form className="form" onSubmit={addLead}>
                  <div className="field"><label htmlFor="fl-name">Lead</label><input id="fl-name" value={form.leadName} onChange={(e) => setForm({ ...form, leadName: e.target.value })} placeholder="Nome do contato" /></div>
                  <div className="field"><label htmlFor="fl-company">Empresa</label><input id="fl-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
                  <div className="field"><label htmlFor="fl-cad">Cadência</label>
                    <select id="fl-cad" value={form.cadenceId} onChange={(e) => setForm({ ...form, cadenceId: e.target.value })}>{cadences.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                  </div>
                  <div className="field"><label htmlFor="fl-int">Interesse</label>
                    <select id="fl-int" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>{INTERESTS.map((i) => <option key={i}>{i}</option>)}</select>
                  </div>
                  <div className="field"><label htmlFor="fl-start">Dia 1</label><input id="fl-start" type="date" lang="pt-BR" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value || today })} /></div>
                  <button type="submit" className="btn btn-primary" disabled={!form.leadName.trim()}>Adicionar</button>
                </form>
              </section>
            </div>
          </main>
          <section className="card all">
            <h2>Todos os leads</h2>
            <table className="table" style={{ marginTop: 8 }}>
              <thead><tr><th>Lead</th><th>Cadência</th><th>Progresso</th><th>Último resultado</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {enrollments.map((e) => {
                  const c = findCadence(cadences, e.cadenceId);
                  const n = nextTouchFull(e, c, today, settings);
                  const last = e.touches[e.touches.length - 1];
                  return (
                    <tr key={e.id}>
                      <td><b>{e.leadName}</b><div className="small muted">{e.company}</div></td>
                      <td className="muted">{c?.name ?? "Cadência removida"}</td>
                      <td><span className="dots">{(c?.steps ?? []).map((_, i) => {
                        const t = e.touches[i];
                        return <i key={i} title={t ? OUTCOME_LABEL[t.outcome] : undefined} className={t ? `done o-${t.outcome}` : i === e.touches.length && e.status === "ativa" ? "next" : ""} />;
                      })}</span></td>
                      <td className="small">{last ? `${OUTCOME_LABEL[last.outcome]} · ${CHANNEL_LABEL[last.channel]} · ${formatShort(last.doneOn)}` : <span className="muted">—</span>}</td>
                      <td>{n ? <span className={`due due-${n.state}`}>{n.state === "atrasado" ? `atrasado ${n.daysLate}d` : n.state === "hoje" ? "hoje" : formatShort(n.dueDate)}</span> : <span className={`status status-${e.status}`}>{FULL_STATUS_LABEL[e.status]}</span>}{e.wrongContact && <span className="small muted"> · contato a corrigir</span>}</td>
                      <td><div className="actions" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn btn-small" disabled={e.touches.length === 0} onClick={() => updateLead(e.id, undoLastFull)}>Desfazer</button>
                        <button type="button" className="btn btn-small" onClick={() => setEnrollments((l) => l.filter((x) => x.id !== e.id))}>Remover</button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="note">Leads “Lead Exemplo A…J” são fictícios, com datas calculadas a partir de hoje. O modo completo guarda uma lista separada do modo simplificado.</p>
          </section>
        </>
      )}

      {tab === "cadencias" && editing && (
        <section className="card" style={{ marginTop: 18 }}>
          <div className="card-head">
            <div className="tabs">{cadences.map((c) => <button key={c.id} type="button" className={`tab ${c.id === editing.id ? "is-active" : ""}`} onClick={() => setEditId(c.id)}>{c.name}<span className="count">{c.steps.length}</span></button>)}</div>
            <div className="actions">
              <button type="button" className="btn btn-small" onClick={newCadence}>Nova cadência</button>
              <button type="button" className="btn btn-small" onClick={() => setState((s) => ({ ...s, cadences: DEFAULT_CADENCES }))}>Restaurar padrão</button>
            </div>
          </div>
          <div className="fields2">
            <div className="field"><label htmlFor="c-name">Nome</label><input id="c-name" value={editing.name} onChange={(e) => setCadence({ ...editing, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="c-desc">Quando usar</label><input id="c-desc" value={editing.description} onChange={(e) => setCadence({ ...editing, description: e.target.value })} /></div>
          </div>
          <p className="hint">Variáveis disponíveis: {TEMPLATE_VARIABLES.map((v) => `{${v}}`).join(" · ")}. A prévia usa um lead fictício.</p>
          {errors.length > 0 && <div className="errors">{errors.map((er) => <p key={er}>{er}</p>)}</div>}
          <div className="editor">
            {editing.steps.map((s, i) => (
              <div className="edit-step" key={`${i}-${s.day}-${s.title}`}>
                <div className="edit-meta">
                  <label>Dia<input type="number" min={1} value={s.day} onChange={(e) => setCadence(updateStep(editing, i, { day: Number(e.target.value) }))} /></label>
                  <label>Canal<select value={s.channel} onChange={(e) => setCadence(updateStep(editing, i, { channel: e.target.value as Channel }))}>{CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABEL[c]}</option>)}</select></label>
                  <label className="grow">Título<input defaultValue={s.title} onBlur={(e) => setCadence(updateStep(editing, i, { title: e.target.value }))} /></label>
                  <button type="button" className="btn btn-small" onClick={() => setCadence(removeStep(editing, i))} aria-label={`Remover toque ${i + 1}`}>Remover</button>
                </div>
                <div className="edit-body">
                  <textarea rows={3} defaultValue={s.template} onBlur={(e) => setCadence(updateStep(editing, i, { template: e.target.value }))} aria-label={`Modelo do toque ${i + 1}`} />
                  <pre className="preview">{renderTemplate(s.template, { nome: "Ana", empresa: "Empresa Exemplo", interesse: "consultoria de importação", sdr: settings.sdrName })}</pre>
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setCadence(addStep(editing, { day: (editing.steps[editing.steps.length - 1]?.day ?? 0) + 2, channel: "email", title: "Novo toque", hint: "", template: "Oi, {nome}!" }))}>Adicionar toque</button>
        </section>
      )}

      {tab === "metricas" && (
        <>
          <div className="stats stats-5">
            <div className="stat"><span>Leads ativos</span><strong>{metrics.totals.active}</strong></div>
            <div className="stat"><span>Cadências concluídas</span><strong>{metrics.totals.concluded}</strong></div>
            <div className="stat stat-ok"><span>Responderam / agendaram</span><strong>{metrics.totals.replied + metrics.totals.scheduled}</strong></div>
            <div className="stat"><span>Taxa de resposta (toques)</span><strong>{metrics.totals.rate}%</strong></div>
            <div className="stat"><span>Taxa de reunião (leads)</span><strong>{metrics.totals.meetingRate}%</strong></div>
          </div>
          <main className="grid grid-even">
            <section className="card">
              <h2>Resposta por canal</h2>
              <table className="table" style={{ marginTop: 8 }}><thead><tr><th>Canal</th><th>Toques</th><th>Respostas</th><th>Taxa</th></tr></thead><tbody>
                {metrics.byChannel.map((c) => <tr key={c.channel}><td><span className={`chan chan-${c.channel}`}>{c.label}</span></td><td>{c.touches}</td><td>{c.responses}</td><td><Bar value={c.rate} /> {c.rate}%</td></tr>)}
              </tbody></table>
            </section>
            <section className="card">
              <h2>Resposta por toque</h2>
              <table className="table" style={{ marginTop: 8 }}><thead><tr><th>Cadência · toque</th><th>Toques</th><th>Taxa</th></tr></thead><tbody>
                {metrics.byStep.map((s) => <tr key={`${s.cadenceId}-${s.stepIndex}`}><td><span className="small muted">{s.cadence}</span><br />{s.title}</td><td>{s.touches}</td><td><Bar value={s.rate} /> {s.rate}%</td></tr>)}
              </tbody></table>
            </section>
          </main>
          <p className="note">Resposta = toque com resultado “Respondeu” ou “Agendou reunião”. Taxa de reunião = leads que agendaram ÷ leads com pelo menos um toque. {metrics.totals.wrongContacts} lead(s) com contato a corrigir.</p>
        </>
      )}
    </div>
  );
}
