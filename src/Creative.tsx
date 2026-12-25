import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Creation, KINDS, STATUSES, TUTORIALS, advance } from './creative';
import { addCraftPhoto, readCraftPhoto, removeCraftPhoto } from './photos';
import type { Data } from './store';

interface Props { data: Data; update: (fn: (d: Data) => Partial<Data>) => void }
const uid = () => crypto.randomUUID();
const drop = (id?: string) => { if (id) removeCraftPhoto(id).catch(() => {}); };

function Picture({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let made = '', gone = false;
    readCraftPhoto(id).then((b) => { if (!gone) setUrl(b ? (made = URL.createObjectURL(b)) : null); }, () => setUrl(null));
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  if (url === null) return <small>Photo gardée sur un autre appareil.</small>;
  return url ? <figure><img src={url} alt="Photo de la création" /></figure> : null;
}

export default function Creative({ data, update }: Props) {
  const [message, setMessage] = useState('');
  const save = (c: Creation) => update((d) => ({ creations: d.creations.map((x) => (x.id === c.id ? c : x)) }));
  const create = (name: string, kind: string, materials: string[] = [], steps: string[] = []) => update((d) => ({ creations: [...d.creations, { id: uid(), name, kind, description: '', status: steps.length ? 'doing' : 'idea', materials: materials.map((text) => ({ id: uid(), text, ready: false })), steps: steps.map((text) => ({ id: uid(), text, done: false })) }] }));

  async function photo(e: ChangeEvent<HTMLInputElement>, done: (id: string) => void) {
    const input = e.target, file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try { done(await addCraftPhoto(file)); setMessage(''); }
    catch { setMessage("Cette photo n'a pas pu être ajoutée."); }
  }
  function submit(e: FormEvent<HTMLFormElement>, done: (get: (k: string) => string) => void) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    done((k) => String(f.get(k) ?? '').trim());
    form.reset();
  }

  return (
    <>
      <section className="g wide">
        <h2>Mes créations</h2>
        {!data.creations.length && <small>Aucune création pour l'instant.</small>}
        {data.creations.map((c) => (
          <div className="item" key={c.id}>
            <strong>{c.name}</strong> <small>{c.kind} · {STATUSES[c.status]} · {advance(c)} %</small>
            <progress max={100} value={advance(c)} />
            {c.photo && <Picture id={c.photo} />}
            <details>
              <summary>Ouvrir</summary>
              <select aria-label={`Statut de ${c.name}`} value={c.status} onChange={(e) => save({ ...c, status: e.target.value as Creation['status'] })}>{Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <label className="stack">Description<textarea rows={3} value={c.description} onChange={(e) => save({ ...c, description: e.target.value })} /></label>
              {(['materials', 'steps'] as const).map((field) => (
                <div key={field}>
                  <strong>{field === 'steps' ? 'Étapes' : 'Matériel'}</strong>
                  {c[field].map((x) => {
                    const on = 'done' in x ? x.done : x.ready;
                    return (
                      <div className="row" key={x.id}>
                        <label><input type="checkbox" checked={on} onChange={() => save({ ...c, [field]: c[field].map((y) => (y.id === x.id ? { ...y, [field === 'steps' ? 'done' : 'ready']: !on } : y)) })} /><span>{x.text}</span></label>
                        <button aria-label={`Retirer ${x.text}`} onClick={() => save({ ...c, [field]: c[field].filter((y) => y.id !== x.id) })}>✕</button>
                      </div>
                    );
                  })}
                  <form onSubmit={(e) => submit(e, (get) => { if (get('text')) save({ ...c, [field]: [...c[field], field === 'steps' ? { id: uid(), text: get('text'), done: false } : { id: uid(), text: get('text'), ready: false }] }); })}>
                    <input name="text" placeholder={field === 'steps' ? 'Nouvelle étape' : 'Fil, tissu, aiguille…'} aria-label={field === 'steps' ? `Étape pour ${c.name}` : `Matériel pour ${c.name}`} required />
                    <button>{field === 'steps' ? "Ajouter l'étape" : 'Ajouter au matériel'}</button>
                  </form>
                </div>
              ))}
              <label className="file">{c.photo ? 'Changer la photo' : 'Ajouter une photo'}<input type="file" accept="image/*" onChange={(e) => photo(e, (id) => { drop(c.photo); update((d) => ({ creations: d.creations.map((x) => (x.id === c.id ? { ...x, photo: id } : x)) })); })} /></label>
              <button onClick={() => { if (confirm(`Supprimer « ${c.name} » ?`)) { drop(c.photo); update((d) => ({ creations: d.creations.filter((x) => x.id !== c.id) })); } }}>Supprimer la création</button>
            </details>
          </div>
        ))}
        <form onSubmit={(e) => submit(e, (get) => { if (get('name')) create(get('name'), get('kind')); })}>
          <input name="name" placeholder="Nom de la création" aria-label="Nom de la création" required />
          <select name="kind" aria-label="Loisir">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
          <button>Ajouter la création</button>
        </form>
        {message && <p role="status">{message}</p>}
        <small>Les photos restent sur cet appareil. Elles ne sont ni synchronisées ni comprises dans l'export.</small>
      </section>

      <section className="g wide">
        <h2>Carnet d'inspiration</h2>
        {data.inspirations.map((n) => (
          <div className="item" key={n.id}>
            <div>{n.text}</div>
            {n.photo && <Picture id={n.photo} />}
            <div className="two">
              <label className="file">{n.photo ? 'Changer la photo' : 'Ajouter une photo'}<input type="file" accept="image/*" onChange={(e) => photo(e, (id) => { drop(n.photo); update((d) => ({ inspirations: d.inspirations.map((x) => (x.id === n.id ? { ...x, photo: id } : x)) })); })} /></label>
              <button onClick={() => { if (confirm('Supprimer cette idée ?')) { drop(n.photo); update((d) => ({ inspirations: d.inspirations.filter((x) => x.id !== n.id) })); } }}>Supprimer</button>
            </div>
          </div>
        ))}
        <form onSubmit={(e) => submit(e, (get) => { if (get('text')) update((d) => ({ inspirations: [{ id: uid(), text: get('text') }, ...d.inspirations] })); })}>
          <input name="text" placeholder="Une idée, une couleur, un motif…" aria-label="Nouvelle idée" required />
          <button>Garder l'idée</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Apprendre des techniques</h2>
        {TUTORIALS.map((t) => (
          <details key={t.name}>
            <summary>{t.name} · {t.kind}</summary>
            <small>Matériel : {t.materials}</small>
            <ol>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <button onClick={() => { create(t.name, t.kind, t.materials.split(', '), t.steps); setMessage(`« ${t.name} » ajouté à tes créations.`); }}>M'entraîner : ajouter à mes créations</button>
          </details>
        ))}
      </section>
    </>
  );
}
