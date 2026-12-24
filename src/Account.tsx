import { FormEvent, useState } from 'react';
import { supabase } from './cloud';
import type { useSync } from './sync';

const here = () => location.origin + location.pathname;

function explain(message: string) {
  if (/invalid login/i.test(message)) return 'E-mail ou mot de passe incorrect.';
  if (/not confirmed/i.test(message)) return "Confirme d'abord ton adresse avec l'e-mail reçu.";
  if (/rate limit|security purposes/i.test(message)) return 'Trop de tentatives. Réessaie un peu plus tard.';
  if (/password/i.test(message)) return 'Mot de passe refusé : au moins 8 caractères, différent de l’ancien.';
  if (/fetch|network/i.test(message)) return 'Pas de connexion.';
  return `Erreur : ${message}`;
}

export default function Account({ session, status, sync, recovery, endRecovery }: ReturnType<typeof useSync>) {
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<{ error: { message: string } | null }>, success: string) {
    setBusy(true); setMessage('');
    const { error } = await action();
    setMessage(error ? explain(error.message) : success);
    setBusy(false);
    return !error;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (recovery) {
      if (await run(() => supabase.auth.updateUser({ password }), 'Mot de passe changé.')) { setPassword(''); endRecovery(); }
    } else if (creating) {
      await run(() => supabase.auth.signUp({ email, password, options: { emailRedirectTo: here() } }), 'Regarde tes e-mails et clique sur le lien de confirmation.');
    } else if (await run(() => supabase.auth.signInWithPassword({ email, password }), '')) setPassword('');
  }

  return (
    <section className="g wide" id="compte">
      <h2>Compte et synchronisation</h2>
      {session && !recovery ? (
        <>
          <div>{session.user.email}</div>
          <small role="status">{status || 'Synchronisation…'}</small>
          <div className="two">
            <button onClick={() => sync()}>Synchroniser</button>
            <button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Se déconnecter</button>
          </div>
          <small>La déconnexion laisse les données sur cet appareil.</small>
        </>
      ) : (
        <form onSubmit={submit}>
          {!recovery && <input type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" required value={email} onChange={(e) => setEmail(e.target.value)} />}
          <input type="password" autoComplete={creating || recovery ? 'new-password' : 'current-password'} placeholder={recovery ? 'Nouveau mot de passe' : 'Mot de passe'} aria-label="Mot de passe" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button disabled={busy}>{recovery ? 'Changer le mot de passe' : creating ? 'Créer mon compte' : 'Se connecter'}</button>
          {!recovery && (
            <div className="two">
              <button type="button" onClick={() => { setCreating(!creating); setMessage(''); }}>{creating ? "J'ai un compte" : 'Créer un compte'}</button>
              <button type="button" disabled={busy} onClick={() => email ? run(() => supabase.auth.resetPasswordForEmail(email, { redirectTo: here() }), 'Si ce compte existe, un e-mail a été envoyé.') : setMessage("Écris d'abord ton e-mail.")}>Mot de passe oublié</button>
            </div>
          )}
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
