import { useEffect, useState } from 'react';
import surahs from './surahs.json';
import type { Data } from './store';

type Verse = [string, string, string]; // arabe, français, translittération
interface Props { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }
const SURAHS = surahs as [number, string, string, string, number][];
const TOTAL = 6236;
const Arabic = ({ children }: { children: string }) => <div className="arabic right" lang="ar" dir="rtl">{children}</div>;

function useJson<T>(url: string) {
  const [state, set] = useState<{ url: string; value?: T; failed?: boolean }>({ url });
  useEffect(() => {
    let live = true;
    set({ url });
    fetch(url).then((r) => (r.ok ? r.json() : Promise.reject())).then((value) => live && set({ url, value })).catch(() => live && set({ url, failed: true }));
    return () => { live = false; };
  }, [url]);
  return state.url === url ? state : { url };
}

export function Quran({ data, today, update, open }: Props & { open?: { surah: number; verse: number } }) {
  const [surah, setSurah] = useState(open?.surah ?? data.reading?.surah ?? 1);
  const [phonetic, setPhonetic] = useState(false);
  const [limit, setLimit] = useState(Math.max(30, (open?.verse ?? (data.reading?.surah === surah ? data.reading.verse : 0)) + 10));
  const [offline, setOffline] = useState('');
  const { value: verses, failed } = useJson<Verse[]>(`./quran/${surah}.json`);
  const info = SURAHS[surah - 1];
  const reached = data.quranProgress[surah] ?? 0;
  const read = Object.values(data.quranProgress).reduce((a, b) => a + b, 0);
  const choose = (n: number) => { setSurah(n); setLimit(30); };

  const mark = (verse: number) => update((d) => ({
    reading: { surah, verse },
    quranProgress: { ...d.quranProgress, [surah]: verse },
    readLog: [...d.readLog.filter((r) => !(r.day === today && r.surah === surah)), { id: `${today}-${surah}`, day: today, surah, verse }],
  }));
  async function download() {
    try {
      for (let n = 1; n <= 114; n++) { setOffline(`Téléchargement ${n} / 114`); const r = await fetch(`./quran/${n}.json`); if (!r.ok) throw new Error(); await r.text(); }
      setOffline('Coran disponible hors ligne sur cet appareil.');
    } catch { setOffline('Téléchargement interrompu. Réessaie avec internet.'); }
  }

  return (
    <section className="g wide">
      <h2>Coran</h2>
      <select aria-label="Sourate" value={surah} onChange={(e) => choose(Number(e.target.value))}>
        {SURAHS.map(([n, name, fr]) => <option key={n} value={n}>{n}. {name} · {fr}</option>)}
      </select>
      {data.reading && <button onClick={() => { setSurah(data.reading!.surah); setLimit(data.reading!.verse + 20); }}>Dernier repère : {SURAHS[data.reading.surah - 1][1]}, verset {data.reading.verse}</button>}
      <progress max={TOTAL} value={read} aria-label="Progression dans le Coran" />
      <small>{read} versets marqués sur {TOTAL}. Sourate : {reached} / {info[4]}.</small>
      <label><input type="checkbox" checked={phonetic} onChange={(e) => setPhonetic(e.target.checked)} /> Afficher la translittération</label>
      <audio controls preload="none" src={`https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surah}.mp3`} aria-label="Récitation de la sourate" />
      <small>Récitation : Mishary Alafasy (cdn.islamic.network), avec internet.</small>
      <div className="arabic center" lang="ar" dir="rtl">{info[3]}</div>
      {failed && <p role="alert">Sourate indisponible hors ligne. Connecte-toi à internet.</p>}
      {!verses && !failed && <small>Chargement…</small>}
      {verses?.slice(0, limit).map(([ar, fr, latin], i) => {
        const key = `${surah}:${i + 1}`;
        return (
          <div className="item" key={key}>
            <Arabic>{ar}</Arabic>
            {phonetic && <small className="block"><em>{latin}</em></small>}
            <div>{i + 1}. {fr}</div>
            <div className="two">
              <button aria-pressed={reached >= i + 1} onClick={() => mark(i + 1)} aria-label={`Marquer comme lu jusqu'au verset ${i + 1}`}>Lu jusqu'ici</button>
              <button onClick={() => { const note = prompt(`Note sur ${key}`, data.quranNotes[key] ?? ''); if (note !== null) update((d) => ({ quranNotes: { ...d.quranNotes, [key]: note.trim() } })); }}>Note</button>
            </div>
            {data.quranNotes[key] && <small className="block">📝 {data.quranNotes[key]}</small>}
          </div>
        );
      })}
      {verses && limit < verses.length && <button onClick={() => setLimit(limit + 30)}>Afficher la suite</button>}
      {reached > 0 && <button onClick={() => confirm('Effacer le repère de cette sourate ?') && update((d) => ({ quranProgress: { ...d.quranProgress, [surah]: 0 } }))}>Recommencer cette sourate</button>}
      <button onClick={download}>Garder tout le Coran hors ligne</button>
      {offline && <p role="status">{offline}</p>}
      <details>
        <summary>Historique de lecture</summary>
        {[...data.readLog].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 30).map((r) => <div className="row" key={r.id}><small>{new Date(`${r.day}T00:00`).toLocaleDateString('fr-FR')}</small><small>{SURAHS[r.surah - 1][1]}, verset {r.verse}</small></div>)}
      </details>
      <small>Texte uthmani (quranenc.com), traduction de Muhammad Hamidullah (tanzil.net), via le projet quran-json, licence CC BY-SA 4.0.</small>
    </section>
  );
}

interface Dhikr { id: string; title: string; times: number; source: string; ar?: string; latin?: string; fr?: string; verses?: [number, number, number] }
const ADHKAR: Dhikr[] = [
  { id: 'kursi', title: 'Ayat al-Kursi', times: 1, source: 'Coran 2:255 ; avant de dormir : Boukhari 5010', verses: [2, 255, 255] },
  { id: 'ikhlas', title: 'Sourate Al-Ikhlas', times: 3, source: 'Coran 112 ; matin et soir : Abou Dawoud 5082, Tirmidhi 3575', verses: [112, 1, 4] },
  { id: 'falaq', title: 'Sourate Al-Falaq', times: 3, source: 'Coran 113 ; même référence', verses: [113, 1, 5] },
  { id: 'nas', title: 'Sourate An-Nas', times: 3, source: 'Coran 114 ; même référence', verses: [114, 1, 6] },
  { id: 'istighfar', title: 'Sayyid al-istighfar', times: 1, source: 'Boukhari 6306', ar: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', latin: "Allahumma anta Rabbi, la ilaha illa ant, khalaqtani wa ana 'abduk, wa ana 'ala 'ahdika wa wa'dika ma stata't, a'udhu bika min sharri ma sana't, abu'u laka bi ni'matika 'alayya, wa abu'u bi dhanbi, faghfir li, fa innahu la yaghfiru dh-dhunuba illa ant.", fr: "Ô Allah, Tu es mon Seigneur, nulle divinité en dehors de Toi. Tu m'as créé et je suis Ton serviteur. Je respecte Ton pacte et Ta promesse autant que je le peux. Je cherche refuge auprès de Toi contre le mal que j'ai commis. Je reconnais Ton bienfait envers moi et je reconnais mon péché : pardonne-moi, car nul ne pardonne les péchés en dehors de Toi." },
  { id: 'bismillah', title: 'Protection', times: 3, source: 'Abou Dawoud 5088, Tirmidhi 3388', ar: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', latin: "Bismillahi lladhi la yadurru ma'a smihi shay'un fi l-ardi wa la fi s-sama', wa huwa s-Sami'u l-'Alim.", fr: "Au nom d'Allah, avec le nom de qui rien ne peut nuire sur terre ni dans le ciel, et Il est Celui qui entend et qui sait tout." },
  { id: 'subhan', title: 'SubhanAllahi wa bihamdihi', times: 100, source: 'Mouslim 2692', ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', latin: 'SubhanAllahi wa bihamdihi.', fr: 'Gloire et louange à Allah.' },
];

const DUAS: [number, number, number, string][] = [
  [2, 201, 201, 'Le bien ici-bas et dans l’au-delà'], [3, 8, 8, 'La constance du cœur'], [14, 40, 41, 'La prière, pour soi et ses parents'],
  [20, 25, 28, 'Avant de prendre la parole'], [20, 114, 114, 'Demander plus de savoir'], [23, 118, 118, 'Pardon et miséricorde'],
];

function Verses({ range: [surah, from, to] }: { range: [number, number, number] }) {
  const { value, failed } = useJson<Verse[]>(`./quran/${surah}.json`);
  if (failed) return <small>Texte indisponible hors ligne.</small>;
  if (!value) return <small>Chargement…</small>;
  // Pour un passage extrait, seule la partie demandée est affichée.
  const list = value.slice(from - 1, to);
  return <>{list.map(([ar, fr, latin], i) => <div key={i}><Arabic>{ar}</Arabic><small className="block"><em>{latin}</em></small><div>{fr}</div></div>)}</>;
}

export function Adhkar({ data, today, update, now }: Props & { now: Date }) {
  const moment = now.getHours() < 12 ? 'matin' : 'soir';
  const [counts, setCounts] = useState<Record<string, number>>({});
  const key = `${today}:${moment}`;
  const done = data.adhkar[key] ?? [];
  return (
    <section className="g wide">
      <h2>Adhkar du {moment}</h2>
      <small>{done.length} / {ADHKAR.length} faits.</small>
      {ADHKAR.map((d) => {
        const finished = done.includes(d.id), n = finished ? d.times : counts[d.id] ?? 0;
        return (
          <details className="item" key={d.id}>
            <summary><span className="grow">{finished && '✓ '}{d.title}</span><small>×{d.times}</small></summary>
            {d.verses ? <Verses range={d.verses} /> : <><Arabic>{d.ar!}</Arabic><small className="block"><em>{d.latin}</em></small><div>{d.fr}</div></>}
            <small className="block">Source : {d.source}</small>
            <button className="tall" disabled={finished} onClick={() => {
              const next = n + 1;
              setCounts({ ...counts, [d.id]: next });
              navigator.vibrate?.(15);
              if (next >= d.times) update((s) => ({ adhkar: { ...s.adhkar, [key]: [...new Set([...(s.adhkar[key] ?? []), d.id])] } }));
            }}>{n} / {d.times}</button>
          </details>
        );
      })}
      <small>Vérifie les textes et les références : ils n'ont pas été relus par une personne qualifiée.</small>
    </section>
  );
}

const PROPHETS: [string, [number, number, number]][] = [
  ['Adam', [2, 30, 39]], ['Nuh (Noé)', [11, 25, 48]], ['Ibrahim (Abraham)', [21, 51, 70]], ['Yusuf (Joseph)', [12, 1, 111]], ['Musa (Moïse)', [28, 1, 43]],
  ['Ayyub (Job)', [21, 83, 84]], ['Sulayman (Salomon)', [27, 15, 44]], ['Yunus (Jonas)', [37, 139, 148]], ['Maryam et ‘Isa (Marie et Jésus)', [19, 16, 36]],
];
const QUIZ: [string, string[], number, string][] = [
  ['Combien de sourates compte le Coran ?', ['99', '114', '120'], 1, 'La dernière, An-Nas, porte le numéro 114.'],
  ['Quelle est la première sourate ?', ['Al-Fatiha', 'Al-Baqara', 'Al-‘Alaq'], 0, 'Coran, sourate 1.'],
  ['Quelle est la plus longue sourate ?', ['An-Nisa', 'Al ‘Imran', 'Al-Baqara'], 2, 'Sourate 2, 286 versets.'],
  ['Quelle sourate porte le nom d’une femme ?', ['Maryam', 'Yusuf', 'Luqman'], 0, 'Sourate 19.'],
  ['Quel prophète a été avalé par un poisson ?', ['Nuh', 'Yunus', 'Hud'], 1, 'Coran 37:142.'],
  ['Quelle sourate ne commence pas par la basmala ?', ['At-Tawba', 'Al-Anfal', 'Yasin'], 0, 'Sourate 9.'],
];

export function Library({ today, read }: { today: string; read: (surah: number, verse: number) => void }) {
  const [shelf, setShelf] = useState('');
  const [hadith, setHadith] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const { value: hadiths, failed } = useJson<[string, string][]>('./nawawi.json');
  const day = Math.floor(new Date(`${today}T12:00`).getTime() / 864e5);
  const index = hadith ?? (hadiths ? day % hadiths.length : 0);
  const shelves = ['Histoires des prophètes', 'Compagnons et grandes figures', 'Invocations du Coran', 'Hadiths', 'Leçon du jour', 'Quiz', 'Les 99 noms d’Allah', 'Récitations'];
  const Hadith = () => (failed ? <small>Indisponible hors ligne.</small> : !hadiths ? <small>Chargement…</small> : (
    <>
      <Arabic>{hadiths[index][0]}</Arabic>
      <div>{hadiths[index][1]}</div>
      <small>Les quarante hadiths d'an-Nawawi, n° {index + 1}. La source et le degré figurent à la fin du texte lorsqu'ils y sont indiqués. Édition : projet hadith-api.</small>
    </>
  ));
  return (
    <section className="g wide">
      <h2>Bibliothèque</h2>
      <div className="two">{shelves.map((s) => <button key={s} aria-pressed={shelf === s} onClick={() => setShelf(s)}>{s}</button>)}</div>
      {shelf === shelves[0] && <><small>Lis chaque récit directement dans le Coran.</small>{PROPHETS.map(([name, [s, a, b]]) => <button key={name} onClick={() => read(s, a)}>{name} · {s}:{a}{b !== a && `-${b}`}</button>)}</>}
      {shelf === shelves[2] && DUAS.map(([s, a, b, title]) => <details className="item" key={`${s}:${a}`}><summary>{title} · {s}:{a}</summary><Verses range={[s, a, b]} /></details>)}
      {shelf === shelves[3] && <>
        <select aria-label="Hadith" value={index} onChange={(e) => setHadith(Number(e.target.value))}>{hadiths?.map((_, i) => <option key={i} value={i}>Hadith {i + 1}</option>)}</select>
        <Hadith />
      </>}
      {shelf === shelves[4] && <><small>Un hadith à méditer chaque jour.</small><Hadith /></>}
      {shelf === shelves[5] && QUIZ.map(([q, choices, good, why], i) => (
        <div className="item" key={q}>
          <div>{q}</div>
          {choices.map((c, j) => <button key={c} aria-pressed={answers[i] === j} onClick={() => setAnswers({ ...answers, [i]: j })}>{c}</button>)}
          {answers[i] !== undefined && <p role="status">{answers[i] === good ? 'Juste.' : `La réponse est ${choices[good]}.`} {why}</p>}
        </div>
      ))}
      {shelf === shelves[7] && <button onClick={() => read(1, 1)}>Ouvrir le Coran et sa récitation</button>}
      {(shelf === shelves[1] || shelf === shelves[6]) && <p role="status">Pas encore de contenu : je n'ai pas de source fiable en français à intégrer pour l'instant.</p>}
    </section>
  );
}
