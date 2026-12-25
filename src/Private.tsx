import { FormEvent, useEffect, useRef, useState } from 'react';
import { AGREED, BOOKS, COMPARE, FAQ, GHUSL, SCHOOLS } from './guide';
import { EMPTY_SECRET, Period, Sealed, Secret, combine, deriveKey, newSalt, seal, unseal } from './vault';
import type { Data } from './store';

const KEY = 'alva-vault';
const readLocal = (): Sealed | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const long = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const days = (p: Period, today: string) => Math.round((Date.parse(p.end || today) - Date.parse(p.start)) / 864e5) + 1;

interface Props { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }

export default function Private({ data, today, update }: Props) {
  const [secret, setSecret] = useState<Secret | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [school, setSchool] = useState(-1);
  const [editing, setEditing] = useState('');
  const key = useRef<{ key: CryptoKey; salt: string } | null>(null);
  const foreign = useRef(false);
  const local = readLocal();
  const exists = !!(local || data.vault);

  const lock = () => { key.current = null; setSecret(null); setEditing(''); };
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') lock(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); key.current = null; };
  }, []);

  async function persist(next: Secret, sync = !!data.vault) {
    if (!key.current) return;
    setSecret(next);
    try {
      const box = await seal(next, key.current.key, key.current.salt);
      localStorage.setItem(KEY, JSON.stringify(box));
      if (!foreign.current) update(() => ({ vault: sync ? box : null }));
      setMessage('');
    } catch { setMessage('Enregistrement impossible sur cet appareil.'); }
  }

  async function open(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), code = String(f.get('code'));
    if (!exists) {
      if (code.length < 6) return setMessage('Choisis au moins 6 caractères.');
      if (code !== f.get('again')) return setMessage('Les deux codes sont différents.');
    }
    setBusy(true); setMessage('');
    try {
      const salt = (local ?? data.vault)?.salt ?? newSalt();
      const k = await deriveKey(code, salt);
      let found = local ? await unseal(local, k) : EMPTY_SECRET;
      let warning = '';
      foreign.current = false;
      if (data.vault) {
        try {
          const remote = await unseal(data.vault, data.vault.salt === salt ? k : await deriveKey(code, data.vault.salt));
          found = local ? combine(found, remote) : remote;
        } catch {
          if (!local) throw new Error('code');
          foreign.current = true;
          warning = 'La copie de ton compte utilise un autre code : elle n’a pas été réunie, et elle n’est pas remplacée.';
        }
      }
      key.current = { key: k, salt };
      if (warning) { setSecret(found); setMessage(warning); }
      else if (exists || code) await persist(found);
    } catch { setMessage('Code incorrect.'); }
    setBusy(false);
  }

  const live = (secret?.periods ?? []).filter((p) => !p.deleted).sort((a, b) => b.start.localeCompare(a.start));
  const current = live.find((p) => !p.end);
  const save = (p: Period, pause?: boolean) => {
    persist({ ...secret!, periods: [...secret!.periods.filter((x) => x.id !== p.id), { ...p, updated: Date.now() }] });
    if (secret!.pausePrayers && pause !== undefined) update(() => ({ prayerPause: pause }));
  };

  function edit(e: FormEvent<HTMLFormElement>, p: Period | null) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const [start, end, notes] = ['start', 'end', 'notes'].map((k) => String(f.get(k)).trim());
    if (!start || start > today || (end && (end < start || end > today))) return setMessage('Vérifie les dates.');
    save({ id: p?.id ?? crypto.randomUUID(), start, end, notes, updated: 0 });
    setEditing(''); form.reset();
  }

  const fields = (p?: Period) => (
    <>
      <label className="stack">Début<input name="start" type="date" max={today} defaultValue={p?.start} required /></label>
      <label className="stack">Fin (vide si en cours)<input name="end" type="date" max={today} defaultValue={p?.end} /></label>
      <label className="stack">Observations<textarea name="notes" rows={2} defaultValue={p?.notes} /></label>
    </>
  );

  function exportPlain() {
    if (!confirm('Le fichier sera lisible par toute personne qui l’ouvre. Continuer ?')) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(live.map(({ start, end, notes }) => ({ debut: start, fin: end, observations: notes })), null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'alva-prive.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function erase() {
    if (!confirm('Effacer définitivement ces données de cet appareil et de ton compte ?')) return;
    localStorage.removeItem(KEY); update(() => ({ vault: null })); lock(); setMessage('Données effacées.');
  }

  return (
    <>
      <section className="g wide">
        <h2>Suivi privé</h2>
        {!secret ? (
          <form onSubmit={open}>
            <small>{exists ? 'Entre ton code.' : 'Choisis un code. Il chiffre tes données sur cet appareil. Si tu l’oublies, elles sont perdues : personne ne peut les récupérer. Une phrase est bien plus sûre que 6 chiffres.'}</small>
            <input name="code" type="password" autoComplete="off" placeholder="Code" aria-label="Code" required />
            {!exists && <input name="again" type="password" autoComplete="off" placeholder="Répète le code" aria-label="Répète le code" required />}
            <button disabled={busy}>{busy ? 'Un instant…' : exists ? 'Déverrouiller' : 'Créer mon espace'}</button>
            {exists && <button type="button" onClick={erase}>Code oublié : tout effacer</button>}
          </form>
        ) : (
          <>
            <button onClick={lock}>Verrouiller</button>
            {current ? (
              <>
                <div className="num">Règles en cours depuis le {long(current.start)} (jour {days(current, today)})</div>
                <button onClick={() => confirm('Noter la fin aujourd’hui ?') && save({ ...current, end: today }, false)}>Noter la fin aujourd'hui</button>
              </>
            ) : (
              <>
                <div>{live[0]?.end ? `Depuis la dernière fin notée : ${Math.max(0, days({ ...live[0], start: live[0].end, end: '' }, today) - 1)} jour(s).` : 'Aucune période en cours.'}</div>
                <button onClick={() => save({ id: crypto.randomUUID(), start: today, end: '', notes: '', updated: 0 }, true)}>Noter un début aujourd'hui</button>
              </>
            )}
            <small>ALVA compte les jours que tu notes. Elle ne décide jamais si tu es en état de pureté.</small>

            <h2>Historique</h2>
            {!live.length && <small>Rien d'enregistré.</small>}
            {live.map((p) => editing === p.id ? (
              <form className="item" key={p.id} onSubmit={(e) => edit(e, p)}>{fields(p)}<button>Enregistrer</button><button type="button" onClick={() => setEditing('')}>Annuler</button></form>
            ) : (
              <div className="item" key={p.id}>
                <div>{long(p.start)} → {p.end ? long(p.end) : 'en cours'} · {days(p, today)} jour(s)</div>
                {p.notes && <small className="block">{p.notes}</small>}
                <div className="two">
                  <button onClick={() => setEditing(p.id)}>Corriger</button>
                  <button onClick={() => confirm('Supprimer cette période ?') && save({ ...p, deleted: true, notes: '' })}>Supprimer</button>
                </div>
              </div>
            ))}
            <details>
              <summary>Ajouter une période passée</summary>
              <form onSubmit={(e) => edit(e, null)}>{fields()}<button>Ajouter la période</button></form>
            </details>
            <details>
              <summary>Confidentialité et sauvegarde</summary>
              <label><input type="checkbox" checked={!!data.vault} onChange={(e) => persist(secret, e.target.checked)} /><span>Sauvegarder une copie chiffrée dans mon compte</span></label>
              <label><input type="checkbox" checked={secret.pausePrayers} onChange={(e) => persist({ ...secret, pausePrayers: e.target.checked })} /><span>Mettre le suivi des prières en pause quand je note un début, le reprendre à la fin</span></label>
              <small>La pause des prières n'est pas chiffrée. Sans la copie, ces données n'existent que sur cet appareil.</small>
              <button onClick={exportPlain}>Exporter en fichier lisible</button>
              <button onClick={erase}>Tout effacer</button>
            </details>
          </>
        )}
        {message && <p role="status">{message}</p>}
      </section>

      <section className="g wide">
        <h2>Guide religieux</h2>
        <small>Résumé non relu par une personne qualifiée. Vérifie-le, et demande un avis pour ta situation.</small>
        <details><summary>Ce sur quoi les quatre écoles s'accordent</summary>{AGREED.map(([t, x]) => <div key={t}><strong>{t}</strong><br />{x}</div>)}</details>
        <details>
          <summary>Comparer les quatre écoles</summary>
          <select aria-label="École" value={school} onChange={(e) => setSchool(Number(e.target.value))}>
            <option value={-1}>Toutes les écoles</option>
            {SCHOOLS.map((s, i) => <option key={s} value={i}>{s}</option>)}
          </select>
          {COMPARE.map((c) => <div className="item" key={c.question}><strong>{c.question}</strong>{SCHOOLS.map((s, i) => (school < 0 || school === i) && <div key={s}><em>{s}</em> : {c.answers[i]}</div>)}</div>)}
          <small>Ouvrages de référence de chaque école, pour vérifier : {SCHOOLS.map((s, i) => `${s}, ${BOOKS[i]}`).join(' ; ')}. Il existe des avis différents au sein d'une même école.</small>
        </details>
        <details><summary>Le ghusl, étape par étape</summary><ol>{GHUSL.map((s) => <li key={s}>{s}</li>)}</ol><small>Déroulé complet recommandé, d'après les descriptions du ghusl du Prophète (Boukhari 248, Mouslim 316 et 332). Ce qui est obligatoire varie : voir la comparaison.</small></details>
        <details><summary>Questions fréquentes</summary>{FAQ.map(([q, a]) => <div key={q}><strong>{q}</strong><br />{a}</div>)}</details>
      </section>
    </>
  );
}
