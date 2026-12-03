'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function JoinPage() {
  return <Suspense fallback={<main className="page">Abrindo entrada…</main>}><JoinFromLink /></Suspense>;
}

function JoinFromLink() {
  const pin = useSearchParams().get('pin') || '';
  return <JoinForm key={pin} initialPin={/^\d{6}$/.test(pin) ? pin : ''} />;
}

function JoinForm({ initialPin }: { initialPin: string }) {
  const router = useRouter();
  const [pin, setPin] = useState(initialPin);
  const [nickname, setNickname] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function join(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'join', pin, nickname }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível entrar.');
      router.push(`/sala/${pin}`);
    } catch (issue) { setError(issue instanceof Error ? issue.message : 'Não foi possível entrar.'); setBusy(false); }
  }
  return <main className="page" style={{maxWidth:650}}><div className="page-head"><h1>Entrar na sala</h1><p>{initialPin ? "O convite já trouxe o PIN. Digite seu nome para participar." : "Digite o PIN de 6 números que o anfitrião compartilhou e seu nome."}</p></div><form className="panel stack" onSubmit={join}><label className="field">PIN da sala<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g,''))} placeholder="123456" required autoComplete="off" /></label><label className="field">Seu nome ou apelido<input maxLength={30} value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="Como a turma conhece você?" required autoComplete="nickname" /></label>{error && <div className="notice error" role="alert">{error}</div>}<button className="button primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar na sala'}</button><p className="muted">Se voltar com a mesma sessão, você recupera sua participação.</p></form></main>;
}
