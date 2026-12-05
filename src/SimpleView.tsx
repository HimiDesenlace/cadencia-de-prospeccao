import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CHANNEL_LABEL,
  DEFAULT_CADENCE,
  buildAgenda,
  markDone,
  markReplied,
  nextTouch,
  progress,
  undoLast,
  type AgendaItem,
  type Enrollment,
} from "./lib/cadence.ts";
import { formatShort, todayIso } from "./lib/dates.ts";
import { STORAGE_KEY, parseEnrollments, serializeEnrollments } from "./lib/storage.ts";
import { demoEnrollments } from "./demo.ts";
import { useToast } from "./ui/toast.tsx";
import { useShortcuts } from "./ui/useShortcuts.ts";

const CADENCE = DEFAULT_CADENCE;
const INTERESTS = ["Consultoria de importação", "Imersão Canton Fair", "Ainda pesquisando"];

function load(today: string): Enrollment[] {
  return parseEnrollments(localStorage.getItem(STORAGE_KEY)) ?? demoEnrollments(today);
}

function dueLabel(item: AgendaItem): string {
  if (item.next.state === "atrasado") return `atrasado ${item.next.daysLate} ${item.next.daysLate === 1 ? "dia" : "dias"}`;
  if (item.next.state === "hoje") return "hoje";
  return formatShort(item.next.dueDate);
}

function Dots({ e }: { e: Enrollment }) {
  return (
    <span className="dots" aria-label={`${e.touches.length} de ${CADENCE.length} toques feitos`}>
      {CADENCE.map((_, i) => (
        <i key={i} className={i < e.touches.length ? "done" : i === e.touches.length && e.status === "ativa" ? "next" : ""} />
      ))}
    </span>
  );
}

export function SimpleView({ toggle }: { toggle: ReactNode }) {
  const today = todayIso();
  const [list, setList] = useState<Enrollment[]>(() => load(today));
  const [form, setForm] = useState({ leadName: "", company: "", interest: INTERESTS[0]!, startDate: today });

  useEffect(() => localStorage.setItem(STORAGE_KEY, serializeEnrollments(list)), [list]);
  const notify = useToast();
  useShortcuts([{ key: "n", label: "Novo lead", run: () => document.getElementById("leadName")?.focus() }]);

  const agenda = useMemo(() => buildAgenda(list, CADENCE, today), [list, today]);
  const todo = [...agenda.atrasado, ...agenda.hoje];

  const update = (id: string, fn: (e: Enrollment) => Enrollment) => setList((l) => l.map((e) => (e.id === id ? fn(e) : e)));

  function add(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form.leadName.trim()) return notify("Informe o nome do lead.", "erro");
    notify(`${form.leadName.trim()} entrou na cadência.`);
    setList((l) => [
      ...l,
      { id: crypto.randomUUID(), leadName: form.leadName.trim(), company: form.company.trim(), interest: form.interest, startDate: form.startDate, touches: [], status: "ativa" },
    ]);
    setForm({ leadName: "", company: "", interest: INTERESTS[0]!, startDate: today });
  }

  return (
    <div className="page" id="conteudo" tabIndex={-1}>
      <header className="hero topline">
        <div>
          <p className="eyebrow">Rotina de SDR · cadência de prospecção · modo simplificado</p>
          <h1>Qual toque eu faço hoje, e com quem?</h1>
          <p className="lead">
            Cada lead novo entra numa sequência planejada de contatos por canal. A tela mostra o que vence hoje, o que já
            atrasou e, ao marcar um toque como feito, agenda o próximo mantendo o espaçamento da cadência.
          </p>
        </div>
        {toggle}
      </header>

      <section className="card" style={{ marginTop: 20 }}>
        <div className="card-head">
          <h2>Cadência padrão · {CADENCE.length} toques em {CADENCE[CADENCE.length - 1]!.day} dias</h2>
          <span className="hint">Toque atrasado empurra os próximos: o intervalo entre contatos é mantido.</span>
        </div>
        <div className="strip" style={{ "--n": CADENCE.length } as React.CSSProperties}>
          {CADENCE.map((s, i) => (
            <div className="step" key={i}>
              <span className="day">Dia {s.day}</span>
              <b>{s.title}</b>
              <span className={`chan chan-${s.channel}`}>{CHANNEL_LABEL[s.channel]}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="stats">
        <div className="stat stat-late"><span>Atrasados</span><strong>{agenda.atrasado.length}</strong></div>
        <div className="stat stat-today"><span>Para hoje</span><strong>{agenda.hoje.length}</strong></div>
        <div className="stat"><span>Próximos dias</span><strong>{agenda.proximo.length}</strong></div>
        <div className="stat"><span>Fora da cadência</span><strong>{agenda.encerradas.length}</strong></div>
      </div>

      <main className="grid">
        <section className="card">
          <div className="card-head">
            <h2>Para fazer hoje</h2>
            <span className="hint">{todo.length === 0 ? "Nada pendente" : `${todo.length} toques, atrasados primeiro`}</span>
          </div>
          {todo.length === 0 ? (
            <div className="ui-empty"><span className="ui-empty-icon" aria-hidden="true">✓</span><b>Tudo em dia.</b><span>Os próximos toques aparecem aqui quando vencerem.</span></div>
          ) : (
            <ul className="todo">
              {todo.map((item) => {
                const { enrollment: e, next } = item;
                return (
                  <li key={e.id} className={next.state === "atrasado" ? "is-late" : "is-today"}>
                    <div>
                      <div className="who">
                        <b>{e.leadName}</b>
                        {e.company && <span className="muted small">{e.company}</span>}
                        <span className={`due due-${next.state}`}>{dueLabel(item)}</span>
                      </div>
                      <p className="what">
                        <span className={`chan chan-${next.step.channel}`}>{CHANNEL_LABEL[next.step.channel]}</span>{" "}
                        Toque {next.stepIndex + 1} de {CADENCE.length}: <b>{next.step.title}</b>
                        <span className="hint">{next.step.hint}</span>
                      </p>
                    </div>
                    <div className="btns">
                      <button type="button" className="btn btn-primary btn-small" onClick={() => { update(e.id, (x) => markDone(x, CADENCE, today)); notify(`Toque com ${e.leadName} registrado.`); }}>Marcar como feito</button>
                      <button type="button" className="btn btn-small" onClick={() => { update(e.id, markReplied); notify(`${e.leadName} respondeu: passe para a qualificação.`, "info"); }}>Lead respondeu</button>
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
            {agenda.proximo.length === 0 ? (
              <p className="empty">Nenhum toque agendado para os próximos dias.</p>
            ) : (
              <table className="table" style={{ marginTop: 8 }}>
                <tbody>
                  {agenda.proximo.map((item) => (
                    <tr key={item.enrollment.id}>
                      <td><b>{item.enrollment.leadName}</b><div className="small muted">{item.next.step.title}</div></td>
                      <td><span className={`chan chan-${item.next.step.channel}`}>{CHANNEL_LABEL[item.next.step.channel]}</span></td>
                      <td className="muted">{formatShort(item.next.dueDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="card">
            <h2>Colocar lead na cadência</h2>
            <form className="form" onSubmit={add}>
              <div className="field">
                <label htmlFor="leadName">Lead</label>
                <input id="leadName" value={form.leadName} onChange={(e) => setForm({ ...form, leadName: e.target.value })} placeholder="Nome do contato" />
              </div>
              <div className="field">
                <label htmlFor="company">Empresa (opcional)</label>
                <input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="interest">Interesse</label>
                <select id="interest" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>
                  {INTERESTS.map((i) => <option key={i}>{i}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="startDate">Dia 1 da cadência</label>
                <input id="startDate" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value || today })} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={!form.leadName.trim()}>Adicionar</button>
            </form>
          </section>
        </div>
      </main>

      <section className="card all">
        <div className="card-head">
          <h2>Todos os leads na cadência</h2>
          <div className="actions">
            <button type="button" className="btn btn-small" onClick={() => setList(demoEnrollments(today))}>Recarregar exemplo</button>
          </div>
        </div>
        <table className="table" style={{ marginTop: 8 }}>
          <thead><tr><th>Lead</th><th>Interesse</th><th>Progresso</th><th>Próximo toque</th><th></th></tr></thead>
          <tbody>
            {list.map((e) => {
              const n = nextTouch(e, CADENCE, today);
              const p = progress(e, CADENCE);
              return (
                <tr key={e.id}>
                  <td><b>{e.leadName}</b>{e.company && <div className="small muted">{e.company}</div>}</td>
                  <td className="muted">{e.interest}</td>
                  <td><Dots e={e} /> <span className="small muted">{p.done}/{p.total}</span></td>
                  <td>
                    {n ? (
                      <><span className={`due due-${n.state}`}>{n.state === "atrasado" ? `atrasado ${n.daysLate}d` : n.state === "hoje" ? "hoje" : formatShort(n.dueDate)}</span> <span className="small">{CHANNEL_LABEL[n.step.channel]}</span></>
                    ) : (
                      <span className={`status status-${e.status}`}>{e.status === "respondeu" ? "Respondeu" : "Cadência concluída"}</span>
                    )}
                  </td>
                  <td>
                    <div className="actions" style={{ justifyContent: "flex-end" }}>
                      <button type="button" className="btn btn-small" onClick={() => update(e.id, undoLast)} disabled={e.touches.length === 0 || e.status === "respondeu"}>Desfazer toque</button>
                      <button type="button" className="btn btn-small" onClick={() => setList((l) => l.filter((x) => x.id !== e.id))}>Remover</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="note">Os leads “Lead Exemplo A…H” são fictícios e as datas deles são calculadas a partir de hoje. Tudo fica salvo só neste navegador (localStorage).</p>
      </section>
    </div>
  );
}
