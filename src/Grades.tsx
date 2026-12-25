import { FormEvent, useState } from 'react';
import { general, history, impact, needed, plans, subjectId, subjectStats, subjectTarget } from './grades';
import type { Data } from './store';

const f = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const num = (v: FormDataEntryValue | string | null) => Number(String(v ?? '').replace(',', '.'));
const goalFrom = (text: string) => { const n = num(text); return text.trim() && n >= 0 && n <= 20 ? n : null; };
const gap = (average: number, goal: number) => (average >= goal ? 'objectif atteint' : `encore ${f(goal - average)} point(s)`);

function Plans({ subject, target, coef }: { subject: { points: number; weight: number }; target: number; coef: number }) {
  if (subject.points / subject.weight >= target) return null;
  const list = plans(subject, target, coef);
  if (!list.length) return <small>{f(target)} de moyenne ne peut plus être atteint exactement avec de nouvelles notes.</small>;
  return (
    <div>
      <small>Pour atteindre {f(target)}, avec des notes de coefficient {f(coef)} :</small>
      {list.map((p) => <div className="row" key={p.value}><span>{p.count} note{p.count > 1 && 's'} de {p.value}/20</span>{p.count > 15 && <small>très long</small>}</div>)}
      <small>Des notes de {f(target)} ou moins ne suffisent pas à elles seules.</small>
    </div>
  );
}

export default function Grades({ data, today, update }: { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }) {
  const [error, setError] = useState('');
  const [sim, setSim] = useState({ subject: '', value: '', coef: '1', target: '' });
  const stats = subjectStats(data.grades, data.subjects);
  const avg = general(stats);
  const points = history(data.grades, data.subjects);

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, d = new FormData(form);
    const subject = String(d.get('subject')).trim(), value = num(d.get('value')), max = num(d.get('max')), coef = num(d.get('coef'));
    if (!subject || !String(d.get('value')).trim() || !(max > 0) || !(value >= 0 && value <= max) || !(coef > 0)) return setError('Vérifie la note (entre 0 et le barème) et le coefficient.');
    setError('');
    update((s) => ({ grades: [...s.grades, { id: crypto.randomUUID(), subject, value, max, coef, date: String(d.get('date')), comment: String(d.get('comment')).trim() }] }));
    form.reset();
  }

  const setSubject = (id: string, change: { coef?: number; goal?: number | null }) => update((d) => {
    const old = d.subjects.find((s) => s.id === id) ?? { id, coef: 1, goal: null };
    return { subjects: [...d.subjects.filter((s) => s.id !== id), { ...old, ...change }] };
  });

  // Simulateur
  const chosen = stats.find((s) => s.id === sim.subject) ?? stats[0];
  const coef = num(sim.coef);
  const value = num(sim.value);
  const simulated = chosen && coef > 0 && sim.value.trim() && value >= 0 && value <= 20
    ? stats.map((s) => (s.id === chosen.id ? { ...s, average: (s.points + value * coef) / (s.weight + coef) } : s)) : null;
  const target = goalFrom(sim.target) ?? data.goal;
  const need = chosen && coef > 0 && target !== null ? needed(chosen, subjectTarget(stats, chosen.id, target), coef) : null;

  // Courbe
  const low = Math.max(0, Math.floor(Math.min(...points.map((p) => p.average), data.goal ?? 20)) - 1);
  const x = (i: number) => 10 + (i * 280) / Math.max(1, points.length - 1);
  const y = (v: number) => 90 - ((v - low) / (20 - low)) * 80;

  return (
    <>
      <section className="g wide">
        <h2>Moyenne générale</h2>
        <div className="big">{avg === null ? '—' : <>{f(avg)}<small> / 20</small></>}</div>
        <label>Objectif sur 20
          <input key={data.goal ?? ''} inputMode="decimal" className="short" defaultValue={data.goal ?? ''} onBlur={(e) => update(() => ({ goal: goalFrom(e.target.value) }))} />
        </label>
        {avg !== null && data.goal !== null && <small>{gap(avg, data.goal)}</small>}
        {points.length > 1 && (
          <>
            <svg viewBox="0 0 300 100" role="img" aria-label={`Évolution de la moyenne, de ${f(points[0].average)} à ${f(points.at(-1)!.average)}`}>
              {data.goal !== null && <line x1="10" x2="290" y1={y(data.goal)} y2={y(data.goal)} stroke="var(--gold)" strokeDasharray="4 4" />}
              <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points.map((p, i) => `${x(i)},${y(p.average)}`).join(' ')} />
              {points.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.average)} r="3" fill="currentColor" />)}
            </svg>
            <small>Évolution au fil des notes{data.goal !== null && ' (pointillés : objectif)'}.</small>
          </>
        )}
      </section>

      <section className="g wide">
        <h2>Ajouter une note</h2>
        <form onSubmit={add} noValidate>
          <input name="subject" list="subjects" placeholder="Matière" aria-label="Matière de la note" />
          <datalist id="subjects">{stats.map((s) => <option key={s.id} value={s.name} />)}</datalist>
          <div className="two">
            <input name="value" inputMode="decimal" placeholder="Note" aria-label="Note obtenue" />
            <input name="max" inputMode="decimal" defaultValue="20" aria-label="Barème" />
          </div>
          <div className="two">
            <label>Coef. <input name="coef" inputMode="decimal" defaultValue="1" className="short" /></label>
            <input name="date" type="date" defaultValue={today} aria-label="Date de la note" />
          </div>
          <input name="comment" placeholder="Commentaire (facultatif)" aria-label="Commentaire" />
          <button>Ajouter la note</button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>

      {stats.map((s) => (
        <section className="g wide" key={s.id}>
          <h2>{s.name}</h2>
          <div className="num">{f(s.average)} / 20</div>
          {s.goal !== null && <small>Objectif {f(s.goal)} : {gap(s.average, s.goal)}</small>}
          {s.goal !== null && <Plans subject={s} target={s.goal} coef={1} />}
          <div className="two">
            <label>Coef. <input key={s.coef} inputMode="decimal" className="short" defaultValue={s.coef} onBlur={(e) => { const c = num(e.target.value); if (c > 0) setSubject(s.id, { coef: c }); else e.target.value = String(s.coef); }} /></label>
            <label>Objectif <input key={s.goal ?? ''} inputMode="decimal" className="short" defaultValue={s.goal ?? ''} onBlur={(e) => setSubject(s.id, { goal: goalFrom(e.target.value) })} /></label>
          </div>
          <details>
            <summary>Voir les notes</summary>
            {data.grades.filter((g) => subjectId(g.subject) === s.id).sort((a, b) => b.date.localeCompare(a.date)).map((g) => (
              <div className="row" key={g.id}>
                <span>{f(g.value)} / {f(g.max)} · coef. {f(g.coef)}<br /><small>{new Date(`${g.date}T00:00`).toLocaleDateString('fr-FR')}{g.comment && ` · ${g.comment}`}</small></span>
                <button aria-label={`Supprimer la note ${f(g.value)} en ${s.name}`} onClick={() => confirm('Supprimer cette note ? Pour la corriger, supprime-la puis ajoute la bonne.') && update((d) => ({ grades: d.grades.filter((x) => x.id !== g.id) }))}>✕</button>
              </div>
            ))}
          </details>
        </section>
      ))}

      {chosen && (
        <section className="g wide">
          <h2>Simulateur</h2>
          <select aria-label="Matière à simuler" value={chosen.id} onChange={(e) => setSim({ ...sim, subject: e.target.value })}>
            {stats.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="two">
            <input inputMode="decimal" placeholder="Note sur 20" aria-label="Note simulée sur 20" value={sim.value} onChange={(e) => setSim({ ...sim, value: e.target.value })} />
            <label>Coef. <input inputMode="decimal" className="short" aria-label="Coefficient simulé" value={sim.coef} onChange={(e) => setSim({ ...sim, coef: e.target.value })} /></label>
          </div>
          {simulated && <div className="row"><span>Matière : {f(simulated.find((s) => s.id === chosen.id)!.average)}</span><em>Générale : {f(general(simulated)!)}</em></div>}
          <input inputMode="decimal" placeholder={data.goal === null ? 'Moyenne générale visée' : `Moyenne générale visée (${f(data.goal)})`} aria-label="Moyenne générale visée" value={sim.target} onChange={(e) => setSim({ ...sim, target: e.target.value })} />
          {need !== null && (
            <p role="status">
              {need > 20 ? `Une seule note en ${chosen.name} ne suffit pas (il faudrait ${f(need)} sur 20).`
                : need <= 0 ? 'Objectif conservé même avec 0 à cette évaluation.'
                : `Il faudrait au moins ${f(Math.ceil(need * 100) / 100)} / 20 à la prochaine note en ${chosen.name}.`}
            </p>
          )}
          {need !== null && need > 20 && (subjectTarget(stats, chosen.id, target!) < 20
            ? <Plans subject={chosen} target={subjectTarget(stats, chosen.id, target!)} coef={coef} />
            : <small>{chosen.name} seule ne suffit pas pour cette moyenne générale : il faut aussi progresser dans d'autres matières.</small>)}
          <h2>Là où une note pèse le plus</h2>
          {impact(stats).slice(0, 3).map((i) => <div className="row" key={i.name}><span>{i.name}</span><small>+{f(i.effect)} sur la générale par point gagné</small></div>)}
          <small>Estimations seulement : les prochains coefficients et évaluations peuvent changer, et les autres notes sont supposées identiques. Le calcul de ton lycée peut aussi différer (arrondis, options).</small>
        </section>
      )}
    </>
  );
}
