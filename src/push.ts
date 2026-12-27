import { useEffect, useRef, useState } from 'react';
import { supabase } from './cloud';
import { reminders } from './notify';
import { dayKey } from './logic';
import type { Place } from './prayer';
import type { Data } from './store';

const SERVER = 'https://epgzocaxbnzhwaijttgv.supabase.co/functions/v1/rappelss';
const KEY = 'alva-push';
const read = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Les rappels des 7 prochains jours, tels qu'ils seront confiés au serveur. */
export function upcoming(data: Data, place: Place | null, now: Date) {
  const rows: { send_at: string; tag: string; body: string; page: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
    const day = dayKey(date);
    for (const r of reminders(data, place, date)) {
      if (!r.show) continue;
      const at = new Date(`${day}T${r.show}`);
      if (at > now) rows.push({ send_at: at.toISOString(), tag: r.id, body: r.text, page: r.page });
    }
  }
  return rows;
}

export function usePush(data: Data, place: Place | null, now: Date, userId: string | undefined) {
  const [endpoint, setEndpoint] = useState(read);
  const [message, setMessage] = useState('');
  const sent = useRef('');
  const active = !!endpoint && !!userId;
  const remember = (value: string) => {
    setEndpoint(value); sent.current = '';
    try { value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY); } catch { /* reste en mémoire */ }
  };
  const subscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();

  // Déconnexion : cet appareil ne doit plus rien recevoir.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && read()) { remember(''); subscription().then((s) => s?.unsubscribe()).catch(() => {}); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const rows = active ? upcoming(data, place, now) : [];
  const fingerprint = active ? JSON.stringify(rows) : '';
  useEffect(() => {
    if (!active || fingerprint === sent.current) return;
    const id = setTimeout(async () => {
      try {
        const removed = await supabase.from('alva_push_queue').delete().eq('endpoint', endpoint).gt('send_at', new Date().toISOString());
        if (removed.error) throw removed.error;
        const later = rows.filter((r) => Date.parse(r.send_at) > Date.now());
        if (later.length) {
          const added = await supabase.from('alva_push_queue').insert(later.map((r) => ({ ...r, endpoint })));
          if (added.error) throw added.error;
        }
        sent.current = fingerprint; setMessage('');
      } catch { setMessage('Les rappels n’ont pas pu être confiés au serveur. Nouvel essai plus tard.'); }
    }, 2000);
    return () => clearTimeout(id);
  }, [fingerprint, active, endpoint, now]);

  async function enable() {
    setMessage('Activation…');
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setMessage('Autorise d’abord les notifications.');
      const response = await fetch(SERVER);
      const { publicKey } = await response.json();
      if (!response.ok || !publicKey) throw new Error('serveur');
      await (await subscription())?.unsubscribe();
      const registration = await navigator.serviceWorker.ready;
      const made = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) });
      const { keys } = made.toJSON();
      const saved = await supabase.from('alva_push_subs').upsert({ endpoint: made.endpoint, p256dh: keys!.p256dh, auth: keys!.auth }, { onConflict: 'endpoint' });
      if (saved.error) throw saved.error;
      remember(made.endpoint); setMessage('');
    } catch { setMessage('Activation impossible. Vérifie que les deux étapes Supabase sont faites, et ta connexion.'); }
  }

  async function disable() {
    try {
      const removed = await supabase.from('alva_push_subs').delete().eq('endpoint', endpoint);
      if (removed.error) throw removed.error;
      await (await subscription())?.unsubscribe();
      remember(''); setMessage('');
    } catch { setMessage('Désactivation impossible pour le moment. Réessaie avec internet.'); }
  }

  async function test() {
    const added = await supabase.from('alva_push_queue').insert({ endpoint, send_at: new Date().toISOString(), tag: `essai-${Date.now()}`, body: 'Essai réussi : le rappel vient du serveur.', page: 'rappels' });
    setMessage(added.error ? 'L’essai n’a pas pu être envoyé.' : 'Ferme ALVA : la notification arrive d’ici 2 minutes.');
  }

  return { active, signedIn: !!userId, message, enable, disable, test };
}
