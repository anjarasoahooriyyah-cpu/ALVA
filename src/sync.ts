import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './cloud';
import { merge, sameData } from './merge';
import { Data, EMPTY, parseData } from './store';

const META = 'alva-sync';
type Meta = { owner: string; base: Data };

function readMeta(): Meta | null {
  try {
    const m = JSON.parse(localStorage.getItem(META) ?? 'null');
    return m ? { owner: String(m.owner), base: parseData(JSON.stringify(m.base)) } : null;
  } catch { return null; }
}

export function useSync(data: Data, setData: (f: (d: Data) => Data) => void, enabled: boolean) {
  const [session, setSession] = useState<Session | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [status, setStatus] = useState('');
  const latest = useRef(data);
  latest.current = data;
  const running = useRef(false);
  const declined = useRef('');
  const userId = session?.user.id;

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') { setStatus(''); declined.current = ''; }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const sync = useCallback(async () => {
    if (!userId || !enabled || running.current || declined.current === userId) return;
    running.current = true;
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const read = await supabase.from('alva_data').select('data, updated_at').eq('user_id', userId).maybeSingle();
        if (read.error) throw read.error;
        const meta = readMeta();
        let local = latest.current;
        let base = meta?.base ?? EMPTY;
        // Les données de cet appareil viennent d'un autre compte : ne pas les mélanger.
        const foreign = !!meta && meta.owner !== userId;
        if (foreign) {
          if (!confirm("Cet appareil contient les données d'un autre compte. Les remplacer par celles de ce compte ?")) {
            declined.current = userId; setStatus('Synchronisation arrêtée.'); return;
          }
          base = local;
        }
        const remote = read.data ? parseData(JSON.stringify({ ...base, ...read.data.data })) : null;
        const next = remote ? merge(base, local, remote) : foreign ? EMPTY : local;

        if (!remote || !sameData(next, remote)) {
          const row = { data: next, updated_at: new Date().toISOString() };
          const write = read.data
            ? await supabase.from('alva_data').update(row).eq('user_id', userId).eq('updated_at', read.data.updated_at).select('user_id')
            : await supabase.from('alva_data').insert({ user_id: userId, ...row }).select('user_id');
          if (write.error) throw write.error;
          if (!write.data.length) continue; // un autre appareil a écrit entre-temps
        }
        localStorage.setItem(META, JSON.stringify({ owner: userId, base: next }));
        // Conserve ce qui a été saisi pendant l'envoi.
        setData((current) => { const m = merge(local, current, next); return sameData(m, current) ? current : m; });
        setStatus(`Synchronisé à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`);
        return;
      }
      setStatus('Synchronisation à réessayer.');
    } catch {
      setStatus(navigator.onLine ? 'Synchronisation impossible pour le moment.' : 'Hors ligne : tes changements seront envoyés plus tard.');
    } finally {
      running.current = false;
    }
  }, [userId, enabled, setData]);

  useEffect(() => { const id = setTimeout(sync, 1000); return () => clearTimeout(id); }, [data, sync]);

  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') sync(); };
    const id = setInterval(again, 30_000);
    addEventListener('online', again);
    addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(id); removeEventListener('online', again); removeEventListener('focus', again); document.removeEventListener('visibilitychange', again); };
  }, [sync]);

  return { session, status, sync, recovery, endRecovery: () => setRecovery(false) };
}
