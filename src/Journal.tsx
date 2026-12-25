import { CSSProperties, ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { EMPTY_JOURNAL, Entry, Journal as Book, STICKERS, TINTS, blank, combine, filled, question, search } from './journal';
import { addPhoto, readPhoto, removeAllPhotos, removePhoto } from './photos';
import { Sealed, deriveKey, newSalt, seal, unseal } from './vault';
import { dayKey } from './logic';
import type { Data } from './store';

const KEY = 'alva-diary';
const readLocal = (): Sealed | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const at = (d: string) => new Date(`${d}T00:00`);
const long = (d: string) => at(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

interface Props { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }
type Session = { key: CryptoKey; salt: string };

function Photo({ id, k, onRemove }: { id: string; k: CryptoKey; onRemove: () => void }) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let made = '', gone = false;
    readPhoto(id, k).then((b) => { if (!gone) setUrl(b ? (made = URL.createObjectURL(b)) : null); }, () => setUrl(null));
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [id, k]);
  if (url === null) return <small>Photo gardée sur un autre appareil.</small>;
  return <figure>{url && <img src={url} alt="Souvenir ajouté à cette page" />}<button onClick={onRemove}>Retirer la photo</button></figure>;
}

export default function Journal({ data, today, update }: Props) {
  const [book, setBook] = useState<Book | null>(null);
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Valeurs lues par les écritures différées : toujours la dernière version.
  const s = useRef<{ session: Session | null; book: Book | null; sync: boolean; foreign: boolean; written: string; timer: number; queue: Promise<void>; picking: boolean }>(
    { session: null, book: null, sync: !!data.journal, foreign: false, written: '', timer: 0, queue: Promise.resolve(), picking: false }).current;
  const local = readLocal();
  const exists = !!(local || data.journal);

  function flush() {
    clearTimeout(s.timer); s.timer = 0;
    const session = s.session, next = s.book;
    if (!session || !next) return;
    const sync = s.sync, foreign = s.foreign;
    s.queue = s.queue.then(async () => {
      try {
        const box = await seal(next, session.key, session.salt);
        localStorage.setItem(KEY, JSON.stringify(box));
        if (!foreign) { s.written = sync ? box.data : ''; update(() => ({ journal: sync ? box : null })); }
      } catch { setMessage('Enregistrement impossible sur cet appareil.'); }
    });
  }
  function change(next: Book, now = false) {
    s.book = next; setBook(next);
    clearTimeout(s.timer);
    if (now) flush(); else s.timer = window.setTimeout(flush, 500);
  }
  const lock = () => { if (s.timer) flush(); s.session = null; s.book = null; setBook(null); setQuery(''); };

  useEffect(() => {
    const hide = () => {
      if (document.visibilityState !== 'hidden') return;
      // Le choix d'une photo masque la page sur Android : on ne verrouille pas à ce moment-là.
      if (s.picking) { if (s.timer) flush(); } else lock();
    };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); if (s.timer) flush(); s.session = null; };
  }, []);

  // Une copie venue d'un autre appareil pendant que le journal est ouvert : la réunir.
  useEffect(() => {
    const session = s.session, box = data.journal;
    if (!session || !box || box.data === s.written) return;
    unseal<Book>(box, session.key).then((other) => { s.written = box.data; if (s.book) change(combine(s.book, other)); }, () => { s.foreign = true; });
  }, [data.journal]);

  async function open(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), code = String(f.get('code'));
    if (!exists) {
      if (code.length < 6) return setMessage('Choisis au moins 6 caractères.');
      if (code !== f.get('again')) return setMessage('Les deux codes sont différents.');
    }
    setBusy(true); setMessage('');
    try {
      const salt = (local ?? data.journal)?.salt ?? newSalt();
      const key = await deriveKey(code, salt);
      let found: Book = local ? { ...EMPTY_JOURNAL, ...await unseal<Book>(local, key) } : EMPTY_JOURNAL;
      s.foreign = false; s.sync = !!data.journal;
      if (data.journal) {
        try {
          const remote = await unseal<Book>(data.journal, data.journal.salt === salt ? key : await deriveKey(code, data.journal.salt));
          found = combine(found, remote);
        } catch {
          if (!local) throw new Error('code');
          s.foreign = true;
          setMessage('La copie de ton compte utilise un autre code : elle n’a pas été réunie, et elle n’est pas remplacée.');
        }
      }
      s.session = { key, salt };
      setDate(today); setMonth(today.slice(0, 7));
      change(found, true);
    } catch { setMessage('Code incorrect.'); }
    setBusy(false);
  }

  async function erase() {
    if (!confirm('Effacer définitivement le journal et ses photos de cet appareil et de ton compte ?')) return;
    clearTimeout(s.timer); s.timer = 0; s.session = null; s.book = null;
    await removeAllPhotos().catch(() => {});
    localStorage.removeItem(KEY); update(() => ({ journal: null })); setBook(null); setMessage('Journal effacé.');
  }

  if (!book || !s.session) {
    return (
      <section className="g wide">
        <h2>Journal</h2>
        <form onSubmit={open}>
          <small>{exists ? 'Entre le code du journal.' : 'Choisis un code pour ton journal. Il chiffre tes pages. Si tu l’oublies, elles sont perdues : personne ne peut les récupérer.'}</small>
          <input name="code" type="password" autoComplete="off" placeholder="Code" aria-label="Code" required />
          {!exists && <input name="again" type="password" autoComplete="off" placeholder="Répète le code" aria-label="Répète le code" required />}
          <button disabled={busy}>{busy ? 'Un instant…' : exists ? 'Ouvrir mon journal' : 'Créer mon journal'}</button>
          {exists && <button type="button" onClick={erase}>Code oublié : tout effacer</button>}
        </form>
        {message && <p role="status">{message}</p>}
      </section>
    );
  }

  const stored = book.entries[date];
  const entry = stored && !stored.deleted ? stored : blank(date);
  const set = (patch: Partial<Entry>, now = false) => {
    const current = s.book!.entries[date];
    change({ ...s.book!, entries: { ...s.book!.entries, [date]: { ...(current && !current.deleted ? current : blank(date)), ...patch, updated: Date.now() } } }, now);
  };
  const go = (d: string) => { if (s.timer) flush(); setDate(d); setMonth(d.slice(0, 7)); };

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    s.picking = false;
    const input = e.target, files = [...(input.files ?? [])], session = s.session, day = date;
    input.value = '';
    if (!session) return;
    for (const file of files) {
      try {
        const id = await addPhoto(file, session.key);
        const current = s.book?.entries[day];
        const base = current && !current.deleted ? current : blank(day);
        if (s.book) change({ ...s.book, entries: { ...s.book.entries, [day]: { ...base, photos: [...base.photos, id], updated: Date.now() } } }, true);
      } catch { setMessage("Cette photo n'a pas pu être ajoutée."); }
    }
  }

  function removeEntry() {
    if (!confirm('Supprimer cette page et ses photos ?')) return;
    entry.photos.forEach((id) => removePhoto(id).catch(() => {}));
    set({ ...blank(date), deleted: true }, true);
  }

  async function exportPlain() {
    if (!confirm('Le fichier sera lisible par toute personne qui l’ouvre. Continuer ?')) return;
    const pages = [];
    for (const e of Object.values(s.book!.entries).filter(filled).sort((a, b) => a.date.localeCompare(b.date))) {
      const photos = [];
      for (const id of e.photos) {
        const blob = await readPhoto(id, s.session!.key).catch(() => null);
        if (blob) photos.push(await new Promise<string>((done) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsDataURL(blob); }));
      }
      pages.push({ date: e.date, texte: e.text, citation: e.quote, question: question(e.date), reponse: e.answer, humeur: e.mood, decoration: e.sticker, photos });
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(pages, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'alva-journal.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function addMood(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, name = String(new FormData(form).get('mood')).trim();
    if (name && !book!.moods.includes(name)) change({ ...s.book!, moods: [...s.book!.moods, name], moodsUpdated: Date.now() }, true);
    form.reset();
  }

  const first = at(`${month}-01`);
  const cells = [...Array((first.getDay() + 6) % 7).fill(''), ...Array.from({ length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const shift = (n: number) => setMonth(dayKey(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7));
  const results = search(book, query);
  const tinted = entry.tint ? ({ background: `rgb(${entry.tint} / .3)` } as CSSProperties) : undefined;

  return (
    <>
      <section className="g wide" style={tinted}>
        <h2>{long(date)} {entry.sticker}</h2>
        <select aria-label="Humeur" value={entry.mood} onChange={(e) => set({ mood: e.target.value })}>
          <option value="">Mon humeur…</option>
          {[...new Set([...book.moods, entry.mood].filter(Boolean))].map((m) => <option key={m}>{m}</option>)}
        </select>
        <label className="stack">Ma page<textarea rows={8} value={entry.text} onChange={(e) => set({ text: e.target.value })} placeholder="Écris librement : ta journée, tes pensées, un souvenir…" /></label>
        <label className="stack">Une citation<textarea rows={2} value={entry.quote} onChange={(e) => set({ quote: e.target.value })} /></label>
        <label className="stack">{question(date)}<textarea rows={3} value={entry.answer} onChange={(e) => set({ answer: e.target.value })} /></label>
        {entry.photos.map((id) => <Photo key={id} id={id} k={s.session!.key} onRemove={() => { if (confirm('Retirer cette photo ?')) { removePhoto(id).catch(() => {}); set({ photos: entry.photos.filter((x) => x !== id) }, true); } }} />)}
        <label className="file">Ajouter une photo<input type="file" accept="image/*" multiple onClick={() => { s.picking = true; addEventListener('focus', () => setTimeout(() => { s.picking = false; }, 1000), { once: true }); }} onChange={pick} /></label>
        <details>
          <summary>Décorer la page</summary>
          <div className="tabs">{STICKERS.map((x) => <button key={x || 'aucun'} aria-pressed={entry.sticker === x} onClick={() => set({ sticker: x })}>{x || 'Aucun'}</button>)}</div>
          <div className="tabs">{TINTS.map(([rgb, name]) => <button key={name} aria-pressed={entry.tint === rgb} onClick={() => set({ tint: rgb })}>{name}</button>)}</div>
        </details>
        <details>
          <summary>Mes humeurs</summary>
          <form onSubmit={addMood}><input name="mood" placeholder="Nouvelle humeur (avec un emoji si tu veux)" aria-label="Nouvelle humeur" required /><button>Ajouter l'humeur</button></form>
          {book.moods.map((m) => <div className="row" key={m}><span>{m}</span><button aria-label={`Retirer ${m}`} onClick={() => change({ ...s.book!, moods: s.book!.moods.filter((x) => x !== m), moodsUpdated: Date.now() }, true)}>✕</button></div>)}
        </details>
        {filled(entry) && <button onClick={removeEntry}>Supprimer cette page</button>}
        <small>Enregistrement automatique.</small>
        {message && <p role="status">{message}</p>}
      </section>

      <section className="g wide">
        <h2>Calendrier</h2>
        <div className="row"><button aria-label="Mois précédent" onClick={() => shift(-1)}>‹</button><span>{first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span><button aria-label="Mois suivant" onClick={() => shift(1)}>›</button></div>
        <div className="seven">
          {cells.map((d, i) => d ? (
            <button key={d} disabled={d > today} aria-pressed={d === date} aria-label={long(d)} className={d === today ? 'now' : ''} onClick={() => go(d)}>{Number(d.slice(8))}<br />{filled(book.entries[d]) ? book.entries[d].sticker || '•' : '\u00a0'}</button>
          ) : <span key={i} />)}
        </div>
      </section>

      <section className="g wide">
        <h2>Rechercher</h2>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Un mot, un prénom, une humeur…" aria-label="Rechercher dans le journal" />
        {query && !results.length && <small>Aucune page trouvée.</small>}
        {results.map((e) => <button className="item" key={e.date} onClick={() => { go(e.date); setQuery(''); scrollTo(0, 0); }}>{long(e.date)}<br /><small>{(e.text || e.quote || e.answer || e.mood).slice(0, 90)}</small></button>)}
      </section>

      <section className="g wide">
        <h2>Confidentialité</h2>
        <label><input type="checkbox" checked={s.sync} onChange={(e) => { s.sync = e.target.checked; if (!e.target.checked) update(() => ({ journal: null })); change({ ...s.book! }, true); }} /><span>Sauvegarder une copie chiffrée du texte dans mon compte</span></label>
        <small>Les photos sont chiffrées et restent seulement sur cet appareil. Utilise l'export pour les sauvegarder.</small>
        <button onClick={lock}>Verrouiller</button>
        <button onClick={exportPlain}>Exporter en fichier lisible</button>
        <button onClick={erase}>Tout effacer</button>
      </section>
    </>
  );
}
