import { FormEvent } from 'react';
import type { Data } from './store';

export interface Project {
  id: string; name: string; description: string; category: string; goal: string; status: Status; due: string; notes: string; ideas: string;
  steps: { id: string; text: string; done: boolean }[]; history: string[];
}
export const STATUS = { todo: 'À commencer', doing: 'En cours', paused: 'En pause', done: 'Terminé' } as const;
export type Status = keyof typeof STATUS;
export const progress = (p: Project) => (p.steps.length ? Math.round((p.steps.filter((s) => s.done).length / p.steps.length) * 100) : p.status === 'done' ? 100 : 0);

export default function Projects({ data, today, update }: { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }) {
  const change = (id: string, f: (p: Project) => Partial<Project>) => update((d) => ({ projects: d.projects.map((p) => (p.id === id ? { ...p, ...f(p) } : p)) }));
  const date = (s: string) => new Date(`${s}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const log = (p: Project, text: string) => [...p.history, `${date(today)} : ${text}`].slice(-50);

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    if (!name) return;
    update((d) => ({ projects: [...d.projects, { id: crypto.randomUUID(), name, description: '', category: '', goal: '', status: 'todo', due: '', notes: '', ideas: '', steps: [], history: [`${date(today)} : créé`] }] }));
    form.reset();
  }
  function addStep(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const text = String(new FormData(form).get('step')).trim();
    if (!text) return;
    change(id, (p) => ({ steps: [...p.steps, { id: crypto.randomUUID(), text, done: false }] }));
    form.reset();
  }

  return (
    <section className="g wide">
      <h2>Projets</h2>
      <form onSubmit={add}>
        <input name="name" placeholder="Nom du nouveau projet" aria-label="Nom du nouveau projet" required />
        <button>Créer le projet</button>
      </form>
      {data.projects.map((p) => (
        <details className="item" key={p.id}>
          <summary><span className="grow">{p.name}</span><small>{STATUS[p.status]} · {progress(p)} %</small></summary>
          <progress max="100" value={progress(p)} aria-label={`Progression de ${p.name}`} />
          <select aria-label="Statut" value={p.status} onChange={(e) => { const status = e.target.value as Status; change(p.id, (x) => ({ status, history: log(x, STATUS[status].toLowerCase()) })); }}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {([['description', 'Description'], ['category', 'Catégorie'], ['goal', 'Objectif']] as const).map(([k, label]) => (
            <label className="stack" key={k}>{label}<input value={p[k]} onChange={(e) => change(p.id, () => ({ [k]: e.target.value }))} /></label>
          ))}
          <label className="stack">Date limite (facultative)<input type="date" value={p.due} onChange={(e) => change(p.id, () => ({ due: e.target.value }))} /></label>
          <h2>Étapes</h2>
          {p.steps.map((s) => (
            <div className="row" key={s.id}>
              <label><input type="checkbox" checked={s.done} onChange={() => change(p.id, (x) => ({ steps: x.steps.map((y) => (y.id === s.id ? { ...y, done: !y.done } : y)), history: s.done ? x.history : log(x, `« ${s.text} » fait`) }))} /><span>{s.text}</span></label>
              <button aria-label={`Supprimer l'étape ${s.text}`} onClick={() => change(p.id, (x) => ({ steps: x.steps.filter((y) => y.id !== s.id) }))}>✕</button>
            </div>
          ))}
          <form onSubmit={(e) => addStep(e, p.id)}>
            <input name="step" placeholder="Nouvelle étape" aria-label="Nouvelle étape" required />
            <button>Ajouter l'étape</button>
          </form>
          {([['notes', 'Notes'], ['ideas', 'Idées']] as const).map(([k, label]) => (
            <label className="stack" key={k}>{label}<textarea rows={3} value={p[k]} onChange={(e) => change(p.id, () => ({ [k]: e.target.value }))} /></label>
          ))}
          <details><summary>Historique</summary>{[...p.history].reverse().map((h, i) => <small className="block" key={i}>{h}</small>)}</details>
          <button onClick={() => confirm(`Supprimer le projet « ${p.name} » ?`) && update((d) => ({ projects: d.projects.filter((x) => x.id !== p.id) }))}>Supprimer le projet</button>
        </details>
      ))}
    </section>
  );
}
