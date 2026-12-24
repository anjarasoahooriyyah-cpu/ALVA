import { ChangeEvent, CSSProperties, FormEvent, ReactNode, useEffect, useState } from 'react';
import { PRAYERS, dayKey, mondayOf, schoolDay, weekLetter } from './logic';
import { Data, parseData, useStore } from './store';
import Account from './Account';
import { useSync } from './sync';

const GOAL = 1500;

function Card({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <section className={wide ? 'g wide' : 'g'}><h2>{title}</h2>{children}</section>;
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 30_000);
    addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); removeEventListener('focus', tick); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}

export default function App() {
  const { data, setData, update, restore, error, locked } = useStore();
  const cloud = useSync(data, setData, !locked);
  const [message, setMessage] = useState('');
  const now = useNow();
  const today = dayKey(now);
  const { theme } = data;

  useEffect(() => { document.body.classList.toggle('light', theme.light); }, [theme.light]);

  const water = data.water[today] ?? [];
  const total = water.reduce((a, b) => a + b, 0);
  const setWater = (list: number[]) => update((d) => ({ water: { ...d.water, [today]: list } }));

  const done = data.prayers[today] ?? [];
  const togglePrayer = (name: string) => update((d) => {
    const list = d.prayers[today] ?? [];
    return { prayers: { ...d.prayers, [today]: list.includes(name) ? list.filter((p) => p !== name) : [...list, name] } };
  });

  const monday = mondayOf(now);
  const week = [...Array(7)].map((_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));

  const count = data.tasbih[today] ?? 0;
  const day = schoolDay(now, data.swapWeek);
  const off = !!data.noClass[today];
  const homework = [...data.homework].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));

  function addHomework(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const [subject, title, due] = ['subject', 'title', 'due'].map((k) => String(f.get(k)).trim());
    if (!subject || !title || !due) return;
    update((d) => ({ homework: [...d.homework, { id: crypto.randomUUID(), subject, title, due, done: false }] }));
    form.reset();
  }

  function exportData() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `alva-sauvegarde-${today}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importData(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const next = parseData(await file.text());
      if (confirm('Remplacer les données de cet appareil par cette sauvegarde ?')) { restore(next); setMessage('Sauvegarde restaurée.'); }
    } catch { setMessage("Ce fichier n'est pas une sauvegarde ALVA."); }
    input.value = '';
  }

  const setTheme = (t: Partial<Data['theme']>) => update((d) => ({ theme: { ...d.theme, ...t } }));
  const style = { '--opacity': theme.opacity, '--violet': theme.violet, '--accent': theme.accent } as CSSProperties;

  return (
    <div className="app" style={style}>
      <div className="lights" aria-hidden="true"><i /><i /><i /><i /></div>
      <main>
        <header className="g">
          <strong className="brand">ALVA</strong>
          <h1>Bonjour</h1>
          <small>{now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Semaine {weekLetter(now, data.swapWeek)}</small>
          {error && <p role="alert">{error}</p>}
        </header>

        <div className="grid">
          <Card title="Ma journée" wide>
            {off || !day ? <div className="big">Pas de cours</div> : (
              <>
                <div className="big">Cours jusqu'à <em>{day.end}</em></div>
                <div className="row"><span>{day.leave}</span><span>Départ (trajet 1h20)</span></div>
                <div className="row"><span>{day.start}</span><span>Cours</span></div>
                <div className="row"><span>{day.home}</span><span>Retour à la maison</span></div>
                <div className="row"><span>jusqu'à {day.restEnd}</span><em>Décompression</em></div>
              </>
            )}
            {day && (
              <button aria-pressed={off} onClick={() => update((d) => ({ noClass: { ...d.noClass, [today]: !off } }))}>
                {off ? "J'ai cours aujourd'hui" : "Pas de cours aujourd'hui (vacances, absence)"}
              </button>
            )}
          </Card>

          <Card title="Eau">
            <div className="water">
              <div className="glass" role="img" aria-label={`${total} millilitres sur un repère de ${GOAL}`}><div style={{ height: `${Math.min(100, (total / GOAL) * 100)}%` }} /></div>
              <div><div className="num">{total} ml</div><small>Repère : {GOAL}</small></div>
            </div>
            <button onClick={() => setWater([...water, 250])}>+ 1 verre</button>
            <div className="two">
              <button onClick={() => setWater([...water, 125])}>+ ½</button>
              <button onClick={() => setWater([...water, 50])}>+ 50 ml</button>
            </div>
            <button disabled={!water.length} onClick={() => setWater(water.slice(0, -1))}>Annuler le dernier</button>
          </Card>

          <Card title="Tasbih">
            <div className="big">{count}</div>
            <small>{count >= 33 ? `${Math.floor(count / 33)} × 33 atteint` : 'Repère : 33'}</small>
            <button className="tall" onClick={() => update((d) => ({ tasbih: { ...d.tasbih, [today]: count + 1 } }))}>SubhanAllah +1</button>
            <button disabled={!count} onClick={() => confirm('Remettre le compteur du jour à zéro ?') && update((d) => ({ tasbih: { ...d.tasbih, [today]: 0 } }))}>Remettre à zéro</button>
          </Card>

          <Card title="Prières" wide>
            <div className="five">
              {PRAYERS.map((p) => (
                <button key={p} disabled={data.prayerPause} aria-pressed={done.includes(p)} onClick={() => togglePrayer(p)}>
                  {p}<br />{data.prayerPause ? '–' : done.includes(p) ? '✓' : '○'}
                </button>
              ))}
            </div>
            <button aria-pressed={data.prayerPause} onClick={() => update((d) => ({ prayerPause: !d.prayerPause }))}>
              {data.prayerPause ? 'Reprendre le suivi' : 'Mettre en pause'}
            </button>
          </Card>

          <Card title="Langue des signes" wide>
            <div className="seven">
              {week.map((d) => {
                const key = dayKey(d);
                const on = !!data.sign[key];
                return (
                  <button key={key} disabled={key > today} aria-pressed={on} aria-label={d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
                    className={key === today ? 'now' : ''} onClick={() => update((s) => ({ sign: { ...s.sign, [key]: !on } }))}>
                    {'LMMJVSD'[(d.getDay() + 6) % 7]}<br />{on ? '✓' : d.getDate()}
                  </button>
                );
              })}
            </div>
            <small>Touche un jour pour le cocher ou le décocher.</small>
          </Card>

          <Card title="Devoirs" wide>
            {!homework.length && <small>Aucun devoir ajouté.</small>}
            {homework.map((h) => (
              <div className="row" key={h.id}>
                <label className={h.done ? 'done' : ''}>
                  <input type="checkbox" checked={h.done} onChange={() => update((d) => ({ homework: d.homework.map((x) => x.id === h.id ? { ...x, done: !x.done } : x) }))} />
                  <span>{h.subject} · {h.title}<br /><small>pour le {new Date(`${h.due}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small></span>
                </label>
                <button aria-label={`Supprimer ${h.title}`} onClick={() => confirm(`Supprimer « ${h.title} » ?`) && update((d) => ({ homework: d.homework.filter((x) => x.id !== h.id) }))}>✕</button>
              </div>
            ))}
            <form onSubmit={addHomework}>
              <input name="subject" placeholder="Matière" aria-label="Matière" required />
              <input name="title" placeholder="Devoir" aria-label="Nom du devoir" required />
              <input name="due" type="date" aria-label="Date limite" required />
              <button>Ajouter</button>
            </form>
          </Card>

          <Account {...cloud} />

          <Card title="Réglages" wide>
            <label><input type="checkbox" checked={theme.light} onChange={(e) => setTheme({ light: e.target.checked })} /> Mode clair</label>
            <label className="stack">Transparence du verre
              <input type="range" min="0.15" max="0.75" step="0.05" value={theme.opacity} onChange={(e) => setTheme({ opacity: Number(e.target.value) })} />
            </label>
            <div className="two">
              <label>Violet <input type="color" value={theme.violet} onChange={(e) => setTheme({ violet: e.target.value })} /></label>
              <label>Ambre <input type="color" value={theme.accent} onChange={(e) => setTheme({ accent: e.target.value })} /></label>
            </div>
            <button onClick={() => update((d) => ({ swapWeek: !d.swapWeek }))}>Corriger la semaine A/B</button>
            <div className="two">
              <button onClick={exportData}>Exporter mes données</button>
              <label className="file">Restaurer<input type="file" accept="application/json,.json" onChange={importData} /></label>
            </div>
            <small>{cloud.session ? 'Tes données sont sur cet appareil et dans ton compte.' : 'Sans compte, tes données restent sur cet appareil.'} Le fichier exporté n'est pas chiffré.</small>
            {message && <p role="status">{message}</p>}
          </Card>
        </div>
      </main>
    </div>
  );
}
