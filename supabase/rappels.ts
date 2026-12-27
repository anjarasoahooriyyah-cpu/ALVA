// Fonction Supabase « rappels » : envoie les rappels ALVA arrivés à l'heure.
// GET  : donne la clé publique d'envoi (créée au premier appel).
// POST : envoie les rappels dus. Appelée chaque minute ; elle ne renvoie aucune donnée.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
const SUBJECT = 'https://anjarasoahooriyyah-cpu.github.io/ALVA/';

async function keys() {
  const read = () => db.from('alva_push_keys').select('public_key, private_key').eq('id', 1).maybeSingle();
  let found = await read();
  if (found.error) throw found.error;
  if (!found.data) {
    const made = webpush.generateVAPIDKeys();
    await db.from('alva_push_keys').upsert({ id: 1, public_key: made.publicKey, private_key: made.privateKey }, { onConflict: 'id', ignoreDuplicates: true });
    found = await read();
    if (found.error || !found.data) throw found.error ?? new Error('clés');
  }
  return found.data;
}

async function send() {
  // Retirer les lignes en les lisant : un rappel ne part qu'une fois.
  const due = await db.from('alva_push_queue').delete().lte('send_at', new Date().toISOString()).select();
  if (due.error) throw due.error;
  const recent = due.data.filter((r) => Date.now() - Date.parse(r.send_at) < 30 * 60000);
  if (!recent.length) return;
  const k = await keys();
  webpush.setVapidDetails(SUBJECT, k.public_key, k.private_key);
  const subs = await db.from('alva_push_subs').select().in('endpoint', [...new Set(recent.map((r) => r.endpoint))]);
  if (subs.error) throw subs.error;
  await Promise.all(recent.map(async (r) => {
    const s = subs.data.find((x) => x.endpoint === r.endpoint);
    if (!s) return;
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ tag: r.tag, body: r.body, page: r.page }), { TTL: 1800, urgency: 'high' });
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // L'appareil n'est plus abonné : l'oublier.
      if (status === 404 || status === 410) await db.from('alva_push_subs').delete().eq('endpoint', s.endpoint);
      else console.error('envoi', status);
    }
  }));
}

Deno.serve(async (request) => {
  try {
    if (request.method === 'GET') return new Response(JSON.stringify({ publicKey: (await keys()).public_key }), { headers });
    if (request.method === 'POST') await send();
    return new Response('{"ok":true}', { headers });
  } catch (error) {
    console.error(error);
    return new Response('{"ok":false}', { status: 500, headers });
  }
});
