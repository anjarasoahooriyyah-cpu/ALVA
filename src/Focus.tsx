import { useEffect, useRef, useState } from 'react';
import { Category, Done, IDLE, Timer, elapsed, length, pause, start, stop, tick } from './focus';
import { dayKey, mondayOf } from './logic';
import type { Data } from './store';

const KEY = 'alva-timer';
const CATEGORIES: Record<Category, string> = { devoirs: 'Devoirs', langues: 'Langues', projets: 'Projets', autre: 'Autre' };
const clock = (ms: number) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function beep() {
  try {
    const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
    gain.gain.value = 0.15; osc.frequency.value = 660; osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.6); osc.onended = () => ctx.close();
  } catch { /* son indisponible */ }
  navigator.vibrate?.([200, 100, 200]);
}

/** Bruit de fond généré par l'appareil. */
function noise(kind: string) {
  const ctx = new AudioContext(), buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), out = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    out[i] = kind === 'brown' ? last * 3.5 : white * 0.3;
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  source.buffer = buffer; source.loop = true;
  filter.type = 'lowpass'; filter.frequency.value = kind === 'soft' ? 1200 : 18000;
  gain.gain.value = 0.25;
  source.connect(filter).connect(gain).connect(ctx.destination); source.start();
  return () => { ctx.close(); };
}

export default function Focus({ data, now, hidden, update }: { data: Data; now: Date; hidden: boolean; update: (fn: (d: Data) => Partial<Data>) => void }) {
  const [timer, setTimer] = useState<Timer>(() => {
    try { return { ...IDLE, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return IDLE; }
  });
  const [time, setTime] = useState(Date.now);
  const [sound, setSound] = useState('');
  const [task, setTask] = useState('');
  const [tasks, setTasks] = useState<{ text: string; done: boolean }[]>([]);
  const ref = useRef(timer);
  ref.current = timer;

  const record = (done?: Done) => done && update((d) => (d.focus.some((s) => s.id === done.id) ? {} : { focus: [...d.focus, { id: done.id, day: dayKey(new Date(done.at)), category: done.category, label: done.label, minutes: done.minutes }] }));

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(timer)); } catch { /* en mémoire */ } }, [timer]);
  useEffect(() => {
    if (timer.since === null) return;
    const step = () => {
      const t = Date.now(); setTime(t);
      const r = tick(ref.current, t);
      if (r.timer !== ref.current) { ref.current = r.timer; setTimer(r.timer); record(r.done); beep(); }
    };
    step();
    const id = setInterval(step, 500);
    return () => clearInterval(id);
  }, [timer.since]);
  useEffect(() => (sound ? noise(sound) : undefined), [sound]);

  const running = timer.since !== null;
  const used = elapsed(timer, running ? time : 0);
  const idle = !running && !timer.before && timer.phase === 'work';
  const set = (t: Partial<Timer>) => setTimer({ ...timer, ...t });
  const minutes = (v: string) => Math.min(180, Math.max(1, Math.floor(Number(v)) || 1));
  const today = dayKey(now), monday = dayKey(mondayOf(now));
  const total = (from: string, c?: Category) => data.focus.filter((s) => s.day >= from && s.day <= today && (!c || s.category === c)).reduce((a, s) => a + s.minutes, 0);

  return (
    <section className="g wide" hidden={hidden}>
      <h2>Concentration</h2>
      <div className="two">
        <button disabled={!idle} aria-pressed={timer.mode === 'pomodoro'} onClick={() => set({ mode: 'pomodoro' })}>Pomodoro</button>
        <button disabled={!idle} aria-pressed={timer.mode === 'free'} onClick={() => set({ mode: 'free' })}>Minuteur libre</button>
      </div>
      {timer.mode === 'pomodoro' && (
        <div className="two">
          <label>Travail <input type="number" min="1" max="180" className="short" disabled={!idle} value={timer.work} onChange={(e) => set({ work: minutes(e.target.value) })} /></label>
          <label>Pause <input type="number" min="1" max="180" className="short" disabled={!idle} value={timer.rest} onChange={(e) => set({ rest: minutes(e.target.value) })} /></label>
        </div>
      )}
      <select aria-label="Temps consacré à" disabled={!idle} value={timer.category} onChange={(e) => set({ category: e.target.value as Category })}>
        {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <input aria-label="Sur quoi travailles-tu ?" placeholder="Sur quoi travailles-tu ?" value={timer.label} onChange={(e) => set({ label: e.target.value })} />
      <small className="center">{timer.phase === 'break' ? 'Pause, respire' : 'Travail'}</small>
      <div className="clock" role="timer">{clock(timer.mode === 'pomodoro' ? Math.max(0, length(timer) - used + 999) : used)}</div>
      {timer.mode === 'pomodoro' && <progress max={length(timer)} value={used} aria-label="Avancement" />}
      <div className="two">
        <button onClick={() => { const t = Date.now(); setTime(t); setTimer(running ? pause(timer, t) : start(timer, t)); }}>{running ? 'Mettre en attente' : 'Démarrer'}</button>
        <button disabled={idle} onClick={() => { const r = stop(timer, Date.now()); setTimer(r.timer); record(r.done); }}>Terminer</button>
      </div>
      <select aria-label="Son d'ambiance" value={sound} onChange={(e) => setSound(e.target.value)}>
        <option value="">Sans son</option>
        <option value="brown">Bruit grave</option>
        <option value="soft">Souffle doux</option>
        <option value="white">Bruit blanc</option>
      </select>
      <details>
        <summary>Tâches de la séance</summary>
        <form onSubmit={(e) => { e.preventDefault(); if (task.trim()) setTasks([...tasks, { text: task.trim(), done: false }]); setTask(''); }}>
          <input aria-label="Tâche de la séance" placeholder="Une tâche" value={task} onChange={(e) => setTask(e.target.value)} />
          <button>Ajouter à la séance</button>
        </form>
        {tasks.map((x, i) => <label key={i} className={x.done ? 'done' : ''}><input type="checkbox" checked={x.done} onChange={() => setTasks(tasks.map((y, j) => (j === i ? { ...y, done: !y.done } : y)))} /><span>{x.text}</span></label>)}
      </details>
      <h2>Temps de concentration</h2>
      <div className="row"><span>Aujourd'hui</span><em>{total(today)} min</em></div>
      <div className="row"><span>Cette semaine</span><em>{total(monday)} min</em></div>
      {(Object.keys(CATEGORIES) as Category[]).filter((c) => total(monday, c) > 0).map((c) => <div className="row" key={c}><small>{CATEGORIES[c]}</small><small>{total(monday, c)} min</small></div>)}
      <small>Garde ALVA ouverte pour entendre la fin d'une phase. Si tu la fermes, le temps reste compté, sans alerte.</small>
    </section>
  );
}
