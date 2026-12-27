import { FormEvent, useState } from 'react';
import { DEFAULT_LAYOUT, FULL_ONLY, WIDGETS, move, ordered, width } from './layout';
import { PRESETS, Theme, contrast, isHex, shownColors } from './themes';
import type { Data } from './store';

interface Props { data: Data; pages: { id: string; label: string; icon: string }[]; update: (fn: (d: Data) => Partial<Data>) => void }
const ICONS = ['⌂', '✎', '✓', '☾', '✋', '⚙', '★', '♥', '✿', '☀', '✦', '❖', '♪', '☘'];
const COLORS = [['violet', 'Lumière principale'], ['accent', 'Lumière d’accent'], ['ground', 'Fond'], ['panel', 'Panneaux de verre'], ['ink', 'Texte']] as const;

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="row">
      <span className="grow">{label}</span>
      <input type="color" aria-label={label} value={value} onChange={(e) => { setText(null); onChange(e.target.value); }} />
      <input className="hex" aria-label={`Code HEX, ${label}`} value={text ?? value} maxLength={7} spellCheck={false}
        onChange={(e) => { const v = e.target.value.trim(); setText(v); if (isHex(v)) onChange(v.toLowerCase()); }} onBlur={() => setText(null)} />
    </div>
  );
}

export default function Personalize({ data, pages, update }: Props) {
  const { theme, layout } = data;
  const colors = shownColors(theme);
  const set = (patch: Partial<Theme>) => update((d) => ({ theme: { ...d.theme, ...patch } }));
  // Un thème remplace les couleurs, pas le réglage des animations.
  const apply = (t: Theme) => update((d) => ({ theme: { ...t, calm: d.theme.calm } }));
  const list = ordered(layout);

  function saveAs(e: FormEvent<HTMLFormElement>, done: (name: string) => void) {
    e.preventDefault();
    const form = e.currentTarget, name = String(new FormData(form).get('name')).trim();
    if (name) done(name);
    form.reset();
  }

  return (
    <>
      <section className="g wide">
        <h2>Thèmes</h2>
        <div className="three">{PRESETS.map((p) => <button key={p.name} onClick={() => apply(p.theme)} style={{ borderBottom: `4px solid ${p.theme.violet}` }}>{p.name}</button>)}</div>
        {data.themes.map((t) => (
          <div className="row" key={t.id}>
            <button className="grow" onClick={() => apply(t.theme)}>{t.name}</button>
            <button aria-label={`Supprimer le thème ${t.name}`} onClick={() => confirm(`Supprimer « ${t.name} » ?`) && update((d) => ({ themes: d.themes.filter((x) => x.id !== t.id) }))}>✕</button>
          </div>
        ))}
        <form onSubmit={(e) => saveAs(e, (name) => update((d) => ({ themes: [...d.themes, { id: crypto.randomUUID(), name, theme: d.theme }] })))}>
          <input name="name" placeholder="Nom de mon thème" aria-label="Nom de mon thème" required />
          <button>Enregistrer les couleurs actuelles</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Couleurs</h2>
        {COLORS.map(([key, label]) => <Color key={key} label={label} value={colors[key]} onChange={(v) => set({ [key]: v })} />)}
        {contrast(colors.ink, colors.ground) < 4.5 && <p role="status">Le texte risque d'être difficile à lire sur ce fond.</p>}
        <label><input type="checkbox" checked={theme.light} onChange={(e) => set({ light: e.target.checked, ground: undefined, panel: undefined, ink: undefined })} /><span>Mode clair</span></label>
        <label className="stack">Transparence du verre<input type="range" min="0.15" max="0.75" step="0.05" value={theme.opacity} onChange={(e) => set({ opacity: Number(e.target.value) })} /></label>
        <label><input type="checkbox" checked={!!theme.calm} onChange={(e) => set({ calm: e.target.checked })} /><span>Désactiver les animations</span></label>
      </section>

      <section className="g wide">
        <h2>Mon Accueil</h2>
        {list.map((id, i) => {
          const shown = !layout.hidden.includes(id);
          return (
            <div className="row" key={id}>
              <label className="grow"><input type="checkbox" checked={shown} onChange={() => update((d) => ({ layout: { ...d.layout, hidden: shown ? [...d.layout.hidden, id] : d.layout.hidden.filter((x) => x !== id) } }))} /><span>{WIDGETS[id]}</span></label>
              {!FULL_ONLY.includes(id) && <button aria-label={`Largeur de ${WIDGETS[id]}`} onClick={() => update((d) => ({ layout: { ...d.layout, size: { ...d.layout.size, [id]: width(d.layout, id) === 2 ? 1 : 2 } } }))}>{width(layout, id) === 2 ? 'Large' : 'Petit'}</button>}
              <button aria-label={`Monter ${WIDGETS[id]}`} disabled={!i} onClick={() => update((d) => ({ layout: move(d.layout, id, -1) }))}>↑</button>
              <button aria-label={`Descendre ${WIDGETS[id]}`} disabled={i === list.length - 1} onClick={() => update((d) => ({ layout: move(d.layout, id, 1) }))}>↓</button>
            </div>
          );
        })}
        <small>Deux widgets « Petit » qui se suivent se placent côte à côte.</small>
        <button onClick={() => confirm('Revenir à la disposition d’origine ?') && update(() => ({ layout: DEFAULT_LAYOUT }))}>Disposition d'origine</button>
        {data.layouts.map((l) => (
          <div className="row" key={l.id}>
            <button className="grow" onClick={() => update(() => ({ layout: l.layout }))}>{l.name}</button>
            <button aria-label={`Supprimer la disposition ${l.name}`} onClick={() => confirm(`Supprimer « ${l.name} » ?`) && update((d) => ({ layouts: d.layouts.filter((x) => x.id !== l.id) }))}>✕</button>
          </div>
        ))}
        <form onSubmit={(e) => saveAs(e, (name) => update((d) => ({ layouts: [...d.layouts, { id: crypto.randomUUID(), name, layout: d.layout }] })))}>
          <input name="name" placeholder="Nom de la disposition" aria-label="Nom de la disposition" required />
          <button>Enregistrer cette disposition</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Icônes de la barre</h2>
        {pages.map((p) => (
          <label className="row" key={p.id}><span>{p.label}</span>
            <select className="pick" aria-label={`Icône de ${p.label}`} value={data.icons[p.id || 'accueil'] ?? p.icon} onChange={(e) => update((d) => ({ icons: { ...d.icons, [p.id || 'accueil']: e.target.value } }))}>
              {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
        ))}
      </section>
    </>
  );
}
