import { ChangeEvent, CSSProperties, FormEvent, ReactNode, useEffect, useState } from 'react';
import { PRAYERS, dayKey, mondayOf, schoolDay, weekLetter } from './logic';
import { Data, parseData, useStore } from './store';
import Account from './Account';
import Tasbih from './Tasbih';
import Grades from './Grades';
import Private from './Private';
import Journal from './Journal';
import Wellbeing from './Wellbeing';
import Sport from './Sport';
import Money from './Money';
import Creative from './Creative';
import Evolution from './Evolution';
import Water from './Water';
import Personalize from './Personalize';
import { Widget, ordered, width } from './layout';
import { channels } from './themes';
import Reminders, { Due, useReminders } from './Reminders';
import { reminders } from './notify';
import { usePush } from './push';
import { Adhkar, Library, Quran } from './Spirit';
import Languages, { dueCount } from './Languages';
import { LANGS, Lang } from './langContent';
import Planner from './Planner';
import Calendar from './Calendar';
import Habits, { toggleHabit } from './Habits';
import Projects, { progress } from './Projects';
import Focus from './Focus';
import { planned } from './habits';
import Times, { hm, ready, usePlace } from './Times';
import { prayerTimes } from './prayer';
import { useSync } from './sync';

function Card({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return <section className={wide ? 'g wide' : 'g'}><h2>{title}</h2>{children}</section>;
}

const PAGES = [
  { id: '', label: 'Accueil', icon: '⌂' },
  { id: 'ecole', label: 'École', icon: '✎' },
  { id: 'organiser', label: 'Organiser', icon: '✓' },
  { id: 'spiritualite', label: 'Prière', icon: '☾' },
  { id: 'langues', label: 'Langues', icon: '✋' },
  { id: 'reglages', label: 'Réglages', icon: '⚙' },
];

const HIDDEN: Record<string, string> = { prive: 'Espace privé', journal: 'Journal', bienetre: 'Bien-être', sport: 'Mouvement', argent: 'Argent', creativite: 'Créativité', evolution: 'Mon évolution', eau: 'Eau', rappels: 'Rappels', perso: 'Personnalisation' };

// Adresses en « #/page » : compatibles avec GitHub Pages et le bouton retour d'Android.
function usePage() {
  const read = () => (location.hash.slice(2) in HIDDEN ? location.hash.slice(2) : PAGES.find((p) => location.hash === `#/${p.id}`)?.id ?? '');
  const [page, setPage] = useState(read);
  useEffect(() => {
    const change = () => { setPage(read()); scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  return page;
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
  const page = usePage();
  const [tab, setTab] = useState('Prières');
  const [open, setOpen] = useState<{ surah: number; verse: number }>();
  const faith = (name: string) => page === 'spiritualite' && tab === name;
  const location_ = usePlace();
  const times = ready(location_.place) ? prayerTimes(now, location_.place) : null;
  const at = (...ids: string[]) => ids.includes(page);
  useEffect(() => { if (cloud.recovery) location.hash = '#/reglages'; }, [cloud.recovery]);
  const today = dayKey(now);
  // Sur l'Accueil, chaque widget suit l'ordre et la taille choisis.
  const order = ordered(data.layout);
  const slot = (id: Widget, node: ReactNode) => {
    if (page !== '') return node;
    if (data.layout.hidden.includes(id)) return null;
    return <div className={width(data.layout, id) === 2 ? 'slot wide' : 'slot'} style={{ order: order.indexOf(id) + 1 }}>{node}</div>;
  };
  const push = usePush(data, location_.place, now, cloud.session?.user.id);
  useReminders(data, location_.place, now, push.active);
  const clock = now.toTimeString().slice(0, 5);
  const dueNow = page === '' ? reminders(data, location_.place, now).filter((r) => r.show && r.show <= clock).slice(-3) : [];
  const { theme } = data;

  useEffect(() => {
    document.body.classList.toggle('light', theme.light);
    document.body.classList.toggle('calm', !!theme.calm);
    document.body.style.background = theme.ground ?? '';
  }, [theme.light, theme.calm, theme.ground]);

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
    const extra = { description: String(f.get('description')).trim(), priority: f.get('priority') as 'normale', minutes: Math.max(0, Math.floor(Number(f.get('minutes')) || 0)) };
    update((d) => ({ homework: [...d.homework, { id: crypto.randomUUID(), subject, title, due, done: false, ...extra }] }));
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

  const rgb = theme.panel && channels(theme.panel).join(' ');
  const style = { '--opacity': theme.opacity, '--violet': theme.violet, '--accent': theme.accent, ...(theme.ground && { '--ground': theme.ground }), ...(rgb && { '--tint': rgb }), ...(theme.ink && { '--soft': theme.ink, color: theme.ink }) } as CSSProperties;

  return (
    <div className="app" style={style}>
      <div className="lights" aria-hidden="true"><i /><i /><i /><i /></div>
      <main>
        <header className="g">
          <strong className="brand">ALVA</strong>
          <h1>{HIDDEN[page] ?? (page ? PAGES.find((x) => x.id === page)!.label : 'Bonjour')}</h1>
          <small>{now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · Semaine {weekLetter(now, data.swapWeek)}</small>
          {error && <p role="alert">{error}</p>}
        </header>

        <div className="grid">
          {dueNow.length > 0 && <Card title="Rappels" wide><Due list={dueNow} /></Card>}
          {at('perso') && <Personalize data={data} pages={PAGES} update={update} />}
          {at('reglages') && <a className="g wide link" href="#/perso">Personnaliser ALVA 🎨</a>}
          {at('') && <a className="g wide link last" href="#/perso">Organiser mon Accueil</a>}
          {at('rappels') && <Reminders data={data} place={location_.place} now={now} push={push} update={update} />}
          {at('reglages') && <a className="g wide link" href="#/rappels">Rappels et notifications 🔔</a>}

          {at('', 'ecole') && slot('journee', (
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
            {(data.plans[today] ?? []).map((b) => <div className="row" key={b.id}><span>{b.start}</span><span className={b.done ? 'struck' : ''}>{b.title}</span></div>)}
            {at('') && <a className="link" href="#/organiser">{data.plans[today]?.length ? 'Modifier mon planning' : 'Préparer mon planning'}</a>}
            {day && (
              <button aria-pressed={off} onClick={() => update((d) => ({ noClass: { ...d.noClass, [today]: !off } }))}>
                {off ? "J'ai cours aujourd'hui" : "Pas de cours aujourd'hui (vacances, absence)"}
              </button>
            )}
          </Card>
          ))}

          {at('', 'eau') && slot('eau', <Water data={data} today={today} full={page === 'eau'} update={update} />)}

          {at('spiritualite') && <div className="tabs">{['Prières', 'Coran', 'Adhkar', 'Bibliothèque'].map((t) => <button key={t} aria-pressed={tab === t} onClick={() => { setTab(t); setOpen(undefined); }}>{t}</button>)}</div>}
          {faith('Prières') && <Times now={now} {...location_} />}
          {faith('Prières') && <Tasbih data={data} today={today} update={update} />}
          {faith('Coran') && <Quran data={data} today={today} update={update} open={open} />}
          {faith('Adhkar') && <Adhkar data={data} today={today} now={now} update={update} />}
          {faith('Bibliothèque') && <Library today={today} read={(surah, verse) => { setOpen({ surah, verse }); setTab('Coran'); scrollTo(0, 0); }} />}

          {at('') && slot('tasbih', (
          <Card title="Tasbih">
            <div className="big">{count}</div>
            <small>{count >= 33 ? `${Math.floor(count / 33)} × 33 atteint` : 'Repère : 33'}</small>
            <button className="tall" onClick={() => update((d) => ({ tasbih: { ...d.tasbih, [today]: count + 1 } }))}>SubhanAllah +1</button>
            <button disabled={!count} onClick={() => confirm('Remettre le compteur du jour à zéro ?') && update((d) => ({ tasbih: { ...d.tasbih, [today]: 0 } }))}>Remettre à zéro</button>
            <a className="link" href="#/spiritualite">Tasbih 3D</a>
          </Card>
          ))}

          {(at('') || faith('Prières')) && slot('prieres', (
          <Card title="Prières" wide>
            <div className="five">
              {PRAYERS.map((p) => (
                <button key={p} disabled={data.prayerPause} aria-pressed={done.includes(p)} onClick={() => togglePrayer(p)}>
                  {p}<br />{times && <><small>{hm(times[p])}</small><br /></>}{data.prayerPause ? '–' : done.includes(p) ? '✓' : '○'}
                </button>
              ))}
            </div>
            <button aria-pressed={data.prayerPause} onClick={() => update((d) => ({ prayerPause: !d.prayerPause }))}>
              {data.prayerPause ? 'Reprendre le suivi' : 'Mettre en pause'}
            </button>
          </Card>
          ))}

          {at('langues') && <Languages data={data} now={now} update={update} />}
          {at('') && slot('langues', (
          <Card title="Langues" wide>
            {(Object.keys(LANGS) as Lang[]).map((l) => <div className="row" key={l}><span>{LANGS[l].label}</span><small>{dueCount(data, l, today)} mot(s) à revoir</small></div>)}
            <a className="link" href="#/langues">Réviser</a>
          </Card>
          ))}

          {at('', 'langues') && slot('signes', (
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
          ))}

          {at('') && slot('afaire', (
          <Card title="À faire" wide>
            {!homework.some((h) => !h.done) && <small>Aucun devoir en attente.</small>}
            {homework.filter((h) => !h.done).slice(0, 3).map((h) => (
              <div className="row" key={h.id}><span>{h.subject} · {h.title}</span><em>{new Date(`${h.due}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</em></div>
            ))}
            <a className="link" href="#/ecole">Gérer mes devoirs</a>
          </Card>
          ))}

          {at('ecole') && (
          <Card title="Devoirs" wide>
            {!homework.length && <small>Aucun devoir ajouté.</small>}
            {homework.map((h) => (
              <div className="row" key={h.id}>
                <label className={h.done ? 'done' : ''}>
                  <input type="checkbox" checked={h.done} onChange={() => update((d) => ({ homework: d.homework.map((x) => x.id === h.id ? { ...x, done: !x.done } : x) }))} />
                  <span>{h.subject} · {h.title}<br /><small>pour le {new Date(`${h.due}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}{h.priority === 'haute' && ' · priorité haute'}{!!h.minutes && ` · ${h.minutes} min`}{h.doing && !h.done && ' · en cours'}{h.description && <><br />{h.description}</>}</small></span>
                </label>
                {!h.done && <button aria-pressed={!!h.doing} aria-label={`En cours : ${h.title}`} onClick={() => update((d) => ({ homework: d.homework.map((x) => (x.id === h.id ? { ...x, doing: !x.doing } : x)) }))}>…</button>}
                <button aria-label={`Supprimer ${h.title}`} onClick={() => confirm(`Supprimer « ${h.title} » ?`) && update((d) => ({ homework: d.homework.filter((x) => x.id !== h.id) }))}>✕</button>
              </div>
            ))}
            <form onSubmit={addHomework}>
              <input name="subject" placeholder="Matière" aria-label="Matière" required />
              <input name="title" placeholder="Devoir" aria-label="Nom du devoir" required />
              <input name="due" type="date" aria-label="Date limite" required />
              <input name="description" placeholder="Description (facultative)" aria-label="Description du devoir" />
              <div className="two">
                <select name="priority" aria-label="Priorité" defaultValue="normale"><option value="haute">Priorité haute</option><option value="normale">Priorité normale</option><option value="basse">Priorité basse</option></select>
                <input name="minutes" type="number" min="0" step="5" placeholder="Durée (min)" aria-label="Durée estimée en minutes" />
              </div>
              <button>Ajouter</button>
            </form>
          </Card>
          )}

          {at('ecole') && <Calendar data={data} today={today} update={update} />}
          {at('ecole') && <Grades data={data} today={today} update={update} />}

          {at('organiser') && <Planner data={data} now={now} update={update} />}
          {at('organiser') && <Habits data={data} now={now} update={update} />}
          {at('organiser') && <Projects data={data} today={today} update={update} />}
          <Focus data={data} now={now} hidden={page !== 'organiser'} update={update} />

          {at('') && data.habits.some((h) => planned(h, now)) && slot('habitudes', (
          <Card title="Habitudes du jour" wide>
            {data.habits.filter((h) => planned(h, now)).map((h) => (
              <label key={h.id}><input type="checkbox" checked={!!data.habitLog[today]?.includes(h.id)} onChange={() => toggleHabit(update, today, h.id)} />{h.name}</label>
            ))}
          </Card>
          ))}
          {at('') && data.projects.some((p) => p.status === 'doing') && slot('projets', (
          <Card title="Projets en cours" wide>
            {data.projects.filter((p) => p.status === 'doing').map((p) => <div className="row" key={p.id}><span>{p.name}</span><em>{progress(p)} %</em></div>)}
            <a className="link" href="#/organiser">Voir mes projets</a>
          </Card>
          ))}

          {at('journal') && <Journal data={data} today={today} update={update} />}
          {at('', 'organiser', 'reglages') && slot('journal', <a className="g wide link" href="#/journal">Mon journal 📔</a>)}

          {at('bienetre') && <Wellbeing data={data} now={now} update={update} />}
          {at('sport') && <Sport data={data} now={now} update={update} />}
          {at('', 'organiser') && slot('bienetre', <a className="g link" href="#/bienetre">Bien-être 🌸</a>)}
          {at('', 'organiser') && slot('sport', <a className="g link" href="#/sport">Mouvement 🚶</a>)}

          {at('argent') && <Money data={data} today={today} update={update} />}
          {at('', 'organiser') && slot('argent', <a className="g wide link" href="#/argent">Argent et économies 💰</a>)}

          {at('creativite') && <Creative data={data} update={update} />}
          {at('', 'organiser') && slot('creativite', <a className="g wide link" href="#/creativite">Créativité et broderie 🧵</a>)}

          {at('evolution') && <Evolution data={data} now={now} update={update} />}
          {at('', 'organiser') && slot('evolution', <a className="g wide link" href="#/evolution">{now.getHours() >= 18 ? 'Mon bilan du soir 🌙' : 'Mon évolution 📈'}</a>)}

          {at('prive') && <Private data={data} today={today} update={update} />}
          {(at('reglages') || faith('Prières')) && <a className="g wide link" href="#/prive">Espace privé 🔒</a>}

          {at('reglages') && <Account {...cloud} />}

          {at('reglages') && (
          <Card title="Réglages" wide>
            <button onClick={() => update((d) => ({ swapWeek: !d.swapWeek }))}>Corriger la semaine A/B</button>
            <div className="two">
              <button onClick={exportData}>Exporter mes données</button>
              <label className="file">Restaurer<input type="file" accept="application/json,.json" onChange={importData} /></label>
            </div>
            <small>{cloud.session ? 'Tes données sont sur cet appareil et dans ton compte.' : 'Sans compte, tes données restent sur cet appareil.'} Le fichier exporté n'est pas chiffré.</small>
            {message && <p role="status">{message}</p>}
          </Card>
          )}
        </div>
      </main>
      <nav aria-label="Pages">
        {PAGES.map((x) => (
          <a key={x.id} href={`#/${x.id}`} aria-current={page === x.id ? 'page' : undefined}><span aria-hidden="true">{data.icons[x.id || 'accueil'] ?? x.icon}</span>{x.label}</a>
        ))}
      </nav>
    </div>
  );
}
