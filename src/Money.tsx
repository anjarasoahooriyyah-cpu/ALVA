import { FormEvent, useState } from 'react';
import { IDEAS, TIPS, euros, toCents, totals } from './money';
import type { Data } from './store';

interface Props { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }
const day = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const Gauge = ({ part, of }: { part: number; of: number }) => <progress max={Math.max(1, of)} value={Math.min(part, of)} />;

export default function Money({ data, today, update }: Props) {
  const [kind, setKind] = useState<'recu' | 'depense'>('depense');
  const [message, setMessage] = useState('');
  const [all, setAll] = useState(false);
  const month = today.slice(0, 7);
  const now = totals(data.moves, month);
  const moves = [...data.moves].sort((a, b) => b.day.localeCompare(a.day));

  /** Lit un formulaire, refuse un montant invalide. */
  function read(e: FormEvent<HTMLFormElement>, field: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), cents = toCents(String(f.get(field)));
    setMessage(cents === null ? 'Écris un montant positif, par exemple 12,50.' : '');
    return { form: e.currentTarget, cents, get: (k: string) => String(f.get(k) ?? '').trim() };
  }
  const addMove = (kind: 'recu' | 'depense', cents: number, category: string, note: string, when = today) =>
    update((d) => ({ moves: [...d.moves, { id: crypto.randomUUID(), day: when, kind, cents, category, note }] }));

  return (
    <>
      <section className="g wide">
        <h2>Ce mois-ci</h2>
        <div className="big">{euros(now.left)}</div>
        <div className="row"><span>Reçu</span><span>{euros(now.received)}</span></div>
        <div className="row"><span>Dépensé</span><span>{euros(now.spent)}</span></div>
        <div className="row"><span>Solde depuis le début</span><span>{euros(totals(data.moves).left)}</span></div>
        {data.budget > 0 && (<><Gauge part={now.spent} of={data.budget} /><small>{now.spent > data.budget ? `Budget dépassé de ${euros(now.spent - data.budget)}` : `Il reste ${euros(data.budget - now.spent)} sur ton budget de ${euros(data.budget)}`}</small></>)}
        {Object.entries(now.byCategory).sort((a, b) => b[1] - a[1]).map(([c, v]) => <div className="row" key={c}><small>{c}</small><small>{euros(v)}</small></div>)}
        <form onSubmit={(e) => { const r = read(e, 'budget'); if (r.cents !== null) { update(() => ({ budget: r.cents! })); r.form.reset(); } }}>
          <input name="budget" inputMode="decimal" placeholder="Budget du mois (€)" aria-label="Budget mensuel" required />
          <button>Fixer mon budget</button>
          {data.budget > 0 && <button type="button" onClick={() => update(() => ({ budget: 0 }))}>Retirer le budget</button>}
        </form>
      </section>

      <section className="g wide">
        <h2>Ajouter</h2>
        <div className="two">
          <button aria-pressed={kind === 'depense'} onClick={() => setKind('depense')}>Dépense</button>
          <button aria-pressed={kind === 'recu'} onClick={() => setKind('recu')}>Argent reçu</button>
        </div>
        <form onSubmit={(e) => { const r = read(e, 'amount'); const when = r.get('day'); if (r.cents !== null && when && when <= today) { addMove(kind, r.cents, r.get('category'), r.get('note'), when); r.form.reset(); } }}>
          <input name="amount" inputMode="decimal" placeholder="Montant (€)" aria-label="Montant" required />
          <select name="category" aria-label="Catégorie">{data.categories.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="note" placeholder="Note (facultative)" aria-label="Note" />
          <input name="day" type="date" max={today} defaultValue={today} aria-label="Date" required />
          <button>Enregistrer</button>
        </form>
        {message && <p role="status">{message}</p>}
        <details>
          <summary>Mes catégories</summary>
          <form onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name')).trim(); if (name && !data.categories.includes(name)) update((d) => ({ categories: [...d.categories, name] })); e.currentTarget.reset(); }}>
            <input name="name" placeholder="Nouvelle catégorie" aria-label="Nouvelle catégorie" required /><button>Ajouter la catégorie</button>
          </form>
          {data.categories.map((c) => <div className="row" key={c}><span>{c}</span><button disabled={data.categories.length === 1} aria-label={`Retirer la catégorie ${c}`} onClick={() => update((d) => ({ categories: d.categories.filter((x) => x !== c) }))}>✕</button></div>)}
        </details>
      </section>

      <section className="g wide">
        <h2>Objectifs d'épargne</h2>
        {data.savings.map((s) => (
          <div className="item" key={s.id}>
            <strong>{s.name}</strong> <small>{euros(s.saved)} sur {euros(s.target)} · {Math.floor((s.saved / s.target) * 100)} %</small>
            <Gauge part={s.saved} of={s.target} />
            <form onSubmit={(e) => { const out = (e.nativeEvent as SubmitEvent).submitter?.dataset.out; const r = read(e, 'amount'); if (r.cents !== null) { update((d) => ({ savings: d.savings.map((x) => (x.id === s.id ? { ...x, saved: Math.max(0, x.saved + (out ? -r.cents! : r.cents!)) } : x)) })); r.form.reset(); } }}>
              <input name="amount" inputMode="decimal" placeholder="Montant (€)" aria-label={`Montant pour ${s.name}`} required />
              <div className="two"><button>Mettre de côté</button><button data-out="1">Retirer</button></div>
            </form>
            <button onClick={() => confirm(`Supprimer l'objectif « ${s.name} » ?`) && update((d) => ({ savings: d.savings.filter((x) => x.id !== s.id) }))}>Supprimer l'objectif</button>
          </div>
        ))}
        <form onSubmit={(e) => { const r = read(e, 'target'); if (r.cents !== null && r.get('name')) { update((d) => ({ savings: [...d.savings, { id: crypto.randomUUID(), name: r.get('name'), target: r.cents!, saved: 0 }] })); r.form.reset(); } }}>
          <input name="name" placeholder="Pour quoi ?" aria-label="Nom de l'objectif" required />
          <input name="target" inputMode="decimal" placeholder="Somme visée (€)" aria-label="Somme visée" required />
          <button>Créer l'objectif</button>
        </form>
        <small>ALVA note ce que tu mets de côté. Elle ne touche à aucun compte bancaire.</small>
      </section>

      <section className="g wide">
        <h2>Liste d'envies</h2>
        {data.wishes.map((w) => (
          <div className="item" key={w.id}>
            <div className={w.bought ? 'struck' : ''}>{w.name} · {euros(w.cents)}</div>
            <div className="two">
              {!w.bought && <button onClick={() => update((d) => ({ savings: [...d.savings, { id: crypto.randomUUID(), name: w.name, target: w.cents, saved: 0 }] }))}>En faire un objectif</button>}
              {!w.bought && <button onClick={() => { if (confirm(`Noter l'achat de « ${w.name} » comme dépense ?`)) { addMove('depense', w.cents, data.categories.includes('Loisirs') ? 'Loisirs' : data.categories[0], w.name); update((d) => ({ wishes: d.wishes.map((x) => (x.id === w.id ? { ...x, bought: true } : x)) })); } }}>Acheté</button>}
              <button onClick={() => confirm(`Retirer « ${w.name} » ?`) && update((d) => ({ wishes: d.wishes.filter((x) => x.id !== w.id) }))}>Retirer</button>
            </div>
          </div>
        ))}
        <form onSubmit={(e) => { const r = read(e, 'price'); if (r.cents !== null && r.get('name')) { update((d) => ({ wishes: [...d.wishes, { id: crypto.randomUUID(), name: r.get('name'), cents: r.cents! }] })); r.form.reset(); } }}>
          <input name="name" placeholder="Article" aria-label="Article" required />
          <input name="price" inputMode="decimal" placeholder="Prix (€)" aria-label="Prix" required />
          <button>Ajouter à mes envies</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Historique</h2>
        {!moves.length && <small>Aucune opération.</small>}
        {moves.slice(0, all ? undefined : 10).map((m) => (
          <div className="row" key={m.id}>
            <span>{day(m.day)} · {m.category}{m.note && ` · ${m.note}`}</span>
            <em>{m.kind === 'recu' ? '+' : '−'}{euros(m.cents)}</em>
            <button aria-label={`Supprimer ${m.category} du ${day(m.day)}`} onClick={() => confirm('Supprimer cette opération ?') && update((d) => ({ moves: d.moves.filter((x) => x.id !== m.id) }))}>✕</button>
          </div>
        ))}
        {!all && moves.length > 10 && <button onClick={() => setAll(true)}>Tout voir ({moves.length})</button>}
      </section>

      <section className="g wide">
        <h2>Apprendre</h2>
        {TIPS.map(([t, x]) => <details key={t}><summary>{t}</summary><div>{x}</div></details>)}
        <details>
          <summary>Idées de petits revenus</summary>
          <ul>{IDEAS.map((i) => <li key={i}>{i}</li>)}</ul>
          <small>Avant de commencer, vérifie sur service-public.fr ce qu'il faut déclarer et quel statut est nécessaire, surtout si l'activité devient régulière.</small>
        </details>
      </section>
    </>
  );
}
