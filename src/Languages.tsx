import { FormEvent, useRef, useState } from 'react';
import { LANGS, LESSONS, Lang, TEXTS, Word, baseWords } from './langContent';
import { dayKey } from './logic';
import { isDue, normalise, review } from './srs';
import type { Data } from './store';

export interface OwnWord extends Word { lang: Lang }
export const wordsOf = (data: Data, lang: Lang): Word[] => [...baseWords(lang), ...data.words.filter((w) => w.lang === lang)];
export const dueCount = (data: Data, lang: Lang, today: string) => wordsOf(data, lang).filter((w) => isDue(data.cards[`${lang}:${w.id}`], today)).length;

type Mode = 'cartes' | 'quiz' | 'ecrire' | 'ecouter';
const MODES: Record<Mode, string> = { cartes: 'Cartes', quiz: 'Quiz', ecrire: 'Écrire', ecouter: 'Écouter' };

function speak(text: string, lang: Lang, fail: (m: string) => void) {
  if (!('speechSynthesis' in window)) return fail('La lecture à voix haute n’est pas disponible sur cet appareil.');
  const voices = speechSynthesis.getVoices(), voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (voices.length && !voice) return fail(`Aucune voix « ${LANGS[lang].label.toLowerCase()} » n’est installée sur cet appareil.`);
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS[lang].voice; if (voice) u.voice = voice; u.rate = 0.85;
  speechSynthesis.cancel(); speechSynthesis.speak(u); fail('');
}

/** Enregistrement de sa propre voix, gardé en mémoire seulement : aucune note automatique. */
function Recorder() {
  const [recording, setRecording] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | null>(null);
  async function toggle() {
    if (recording) return recorder.current?.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRecording(false); setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(new Blob(chunks, { type: r.mimeType })); }); };
      recorder.current = r; r.start(); setRecording(true); setError('');
    } catch { setError('Micro indisponible ou refusé.'); }
  }
  return (
    <>
      <button aria-pressed={recording} onClick={toggle}>{recording ? 'Arrêter' : 'M’enregistrer'}</button>
      {url && <audio controls src={url} />}
      {error && <p role="alert">{error}</p>}
    </>
  );
}

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }

export default function Languages({ data, now, update }: Props) {
  const today = dayKey(now);
  const suggested = (Object.keys(LANGS) as Lang[]).map((l) => ({ l, done: data.langLog[`${today}:${l}`]?.total ?? 0, due: dueCount(data, l, today) })).sort((a, b) => a.done - b.done || b.due - a.due)[0].l;
  const [lang, setLang] = useState<Lang>(suggested);
  const [mode, setMode] = useState<Mode>('cartes');
  const [shown, setShown] = useState(false);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<null | boolean>(null);
  const [skip, setSkip] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [text, setText] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const words = wordsOf(data, lang);
  const due = words.filter((w) => isDue(data.cards[`${lang}:${w.id}`], today));
  const [currentId, setCurrentId] = useState('');
  // La carte affichée reste la même jusqu'à « Suivant », même après avoir été notée.
  const word = words.find((w) => w.id === currentId) ?? due.find((w) => !skip.includes(w.id)) ?? due[0];
  const ar = lang === 'ar';
  const foreign = (w: Word) => <span lang={lang} dir={ar ? 'rtl' : 'ltr'} className={ar ? 'arabic' : 'num'}>{w.word}</span>;

  const reset = () => { setShown(false); setAnswer(''); setResult(null); setCurrentId(''); setTurn((t) => t + 1); };
  const next = () => { if (word) setSkip((s) => [...s, word.id].slice(-3)); reset(); };
  function grade(right: boolean) {
    if (!word) return;
    setCurrentId(word.id); setResult(right);
    update((d) => {
      const log = d.langLog[`${today}:${lang}`] ?? { right: 0, total: 0 };
      return { cards: { ...d.cards, [`${lang}:${word.id}`]: review(d.cards[`${lang}:${word.id}`], right, now) }, langLog: { ...d.langLog, [`${today}:${lang}`]: { right: log.right + Number(right), total: log.total + 1 } } };
    });
  }

  const choices = word ? (() => {
    const i = words.indexOf(word);
    const list = [word, ...[5, 11, 17].map((k) => words[(i + k + turn) % words.length]).filter((w) => w.id !== word.id)];
    return [...new Map(list.map((w) => [w.fr, w])).values()].sort((a, b) => ((a.fr.length * 7 + turn) % 5) - ((b.fr.length * 7 + turn) % 5) || a.fr.localeCompare(b.fr));
  })() : [];

  function addWord(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const [fr, w] = ['fr', 'word'].map((k) => String(f.get(k)).trim());
    if (!fr || !w) return;
    update((d) => ({ words: [...d.words, { id: crypto.randomUUID(), lang, fr, word: w, latin: String(f.get('latin') ?? '').trim() }] }));
    form.reset();
  }

  const texts = TEXTS[lang], story = texts[(Math.floor(new Date(`${today}T12:00`).getTime() / 864e5) + text) % texts.length];
  const known = words.filter((w) => (data.cards[`${lang}:${w.id}`]?.box ?? 0) >= 3).length;
  const history = Object.entries(data.langLog).filter(([k]) => k.endsWith(`:${lang}`)).sort().reverse().slice(0, 14);

  return (
    <>
      <section className="g wide">
        <h2>Langues</h2>
        <div className="three">{(Object.keys(LANGS) as Lang[]).map((l) => <button key={l} aria-pressed={lang === l} onClick={() => { setLang(l); setSkip([]); setPick(null); setText(0); setMessage(''); reset(); }}>{LANGS[l].label}</button>)}</div>
        <small>Suggestion du jour : {LANGS[suggested].label.toLowerCase()}. {due.length} mot(s) à revoir en {LANGS[lang].label.toLowerCase()}.</small>
        <div className="row">{(Object.keys(MODES) as Mode[]).map((m) => <button key={m} className="grow" aria-pressed={mode === m} onClick={() => { setMode(m); reset(); }}>{MODES[m]}</button>)}</div>

        {!word ? <p role="status">Tout est revu pour aujourd'hui. Bravo, reviens demain.</p> : (
          <div className="study">
            {mode === 'cartes' && (
              <>
                <div className="big">{word.fr}</div>
                {shown ? <>{foreign(word)}{word.latin && <small>{word.latin}</small>}<button onClick={() => speak(word.word, lang, setMessage)}>Écouter</button></> : <button onClick={() => { setShown(true); setCurrentId(word.id); }}>Voir la réponse</button>}
                {shown && result === null && <div className="two"><button onClick={() => grade(false)}>À revoir</button><button onClick={() => grade(true)}>Je savais</button></div>}
              </>
            )}
            {mode === 'quiz' && (
              <>
                {foreign(word)}{word.latin && <small>{word.latin}</small>}
                {choices.map((c) => <button key={c.id} disabled={result !== null} onClick={() => grade(c.id === word.id)}>{c.fr}</button>)}
              </>
            )}
            {(mode === 'ecrire' || mode === 'ecouter') && (
              <form onSubmit={(e) => { e.preventDefault(); if (result === null && answer.trim()) grade(normalise(answer) === normalise(word.word) || (ar && normalise(answer) === normalise(word.latin))); }}>
                {mode === 'ecrire' ? <div className="big">{word.fr}</div> : <button type="button" onClick={() => { setCurrentId(word.id); speak(word.word, lang, setMessage); }}>Écouter le mot</button>}
                <input aria-label="Ta réponse" placeholder={ar ? 'En arabe ou en lettres latines' : `En ${LANGS[lang].label.toLowerCase()}`} autoCapitalize="off" autoComplete="off" value={answer} onChange={(e) => setAnswer(e.target.value)} />
                <button>Vérifier</button>
              </form>
            )}
            {result !== null && (
              <>
                <p role="status">{result ? 'Correct.' : 'Pas encore : il reviendra bientôt.'} {word.fr} = {word.word}{word.latin && ` (${word.latin})`}</p>
                <button onClick={next}>Suivant</button>
              </>
            )}
          </div>
        )}
        {message && <p role="alert">{message}</p>}
      </section>

      <section className="g wide">
        <h2>Expression orale</h2>
        <small>Écoute un mot, répète-le, puis réécoute-toi. ALVA ne note pas ta prononciation et ne garde pas l'enregistrement.</small>
        <Recorder />
      </section>

      <section className="g wide">
        <h2>Texte du jour · niveau débutant</h2>
        <strong lang={lang} dir={ar ? 'rtl' : 'ltr'}>{story.title}</strong>
        <div lang={lang} dir={ar ? 'rtl' : 'ltr'} className={ar ? 'arabic' : ''}>{story.text}</div>
        <button onClick={() => speak(story.text, lang, setMessage)}>Écouter le texte</button>
        <details key={story.title}><summary>Traduction</summary><small>{story.fr}</small></details>
        <div>{story.question}</div>
        {story.choices.map((c, i) => <button key={c} aria-pressed={pick === i} onClick={() => setPick(i)}>{c}</button>)}
        {pick !== null && <p role="status">{pick === story.answer ? 'Bonne réponse.' : 'Relis le texte et réessaie.'}</p>}
        <button onClick={() => { setText(text + 1); setPick(null); }}>Un autre texte</button>
      </section>

      <section className="g wide">
        <h2>Grammaire</h2>
        {LESSONS[lang].map((l, i) => {
          const id = `${lang}:${i}`;
          return (
            <details key={id}>
              <summary>{data.lessons[id] ? '✓ ' : ''}{l.title}</summary>
              {l.body.map((line) => <div key={line} dir="auto">{line}</div>)}
              <button aria-pressed={!!data.lessons[id]} onClick={() => update((d) => ({ lessons: { ...d.lessons, [id]: !d.lessons[id] } }))}>{data.lessons[id] ? 'Leçon lue' : 'Marquer comme lue'}</button>
            </details>
          );
        })}
        <details>
          <summary>Ajouter mes mots</summary>
          <form onSubmit={addWord}>
            <input name="fr" placeholder="En français" aria-label="Mot en français" required />
            <input name="word" placeholder={`En ${LANGS[lang].label.toLowerCase()}`} aria-label="Mot étranger" dir="auto" required />
            {ar && <input name="latin" placeholder="Prononciation (facultatif)" aria-label="Prononciation" />}
            <button>Ajouter le mot</button>
          </form>
          {data.words.filter((w) => w.lang === lang).map((w) => <div className="row" key={w.id}><span>{w.fr} · {w.word}</span><button aria-label={`Supprimer ${w.fr}`} onClick={() => update((d) => ({ words: d.words.filter((x) => x.id !== w.id) }))}>✕</button></div>)}
        </details>
      </section>

      <section className="g wide">
        <h2>Progression</h2>
        <progress max={words.length} value={known} aria-label="Mots bien connus" />
        <small>{known} mot(s) bien connus sur {words.length}.</small>
        {history.map(([k, v]) => <div className="row" key={k}><small>{new Date(`${k.slice(0, 10)}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small><small>{v.right} juste(s) sur {v.total}</small></div>)}
      </section>
    </>
  );
}
