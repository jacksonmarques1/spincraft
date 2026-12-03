'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { WheelSky } from '@/features/wheel/WheelSky';
import { WinnerDialog } from '@/features/wheel/WinnerDialog';
import { PrizeWheel } from '@/features/wheel/PrizeWheel/PrizeWheel';
import { useRouter } from 'next/navigation';
import { useWheelPresentation } from '@/features/wheel/useWheelPresentation';
import { drawIndex } from '@/features/wheel/draw';
import './Roleta.css';

type Option = { id: string; label: string; color: string };

const colors = ['#ffcd65', '#80d8cb', '#f89b91', '#aba6ec', '#91c4ef', '#ffc29c', '#c3dd86', '#f4a9ce'];
const FREE_SPIN_DURATION_MS = 7200;
const MAX_BOOSTS = 3;
const initialOptions: Option[] = Array.from({ length: 8 }, (_, index) => ({
  id: `option-${index + 1}`,
  label: `Opção ${index + 1}`,
  color: colors[index % colors.length],
}));

function scheduleTone(context: AudioContext, start: number, frequency: number, duration: number, volume: number, type: OscillatorType) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.01);
}

function closeAudio(context: AudioContext | null) {
  if (context && context.state !== 'closed') void context.close().catch(() => {});
}

export default function FreeWheelPage() {
  const [options, setOptions] = useState<Option[]>(initialOptions);
  const [wheelOptions, setWheelOptions] = useState<Option[]>(initialOptions);
  const [withoutRepeat, setWithoutRepeat] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [idleMotion, setIdleMotion] = useState(true);
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const { display, fullscreenButton, isFullscreen, toggleFullscreen } = useWheelPresentation();
  const [usedIds, setUsedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [winner, setWinner] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [stamp, setStamp] = useState(0);
  const [boosts, setBoosts] = useState(0);
  const duration = FREE_SPIN_DURATION_MS + boosts * 450;
  const [error, setError] = useState('');
  const audio = useRef<AudioContext | null>(null);
  const nextId = useRef(initialOptions.length + 1);
  const entries = useMemo(() => options.map((option) => ({ ...option, label: option.label.trim() })).filter((option) => option.label), [options]);
  const remainingCount = withoutRepeat ? entries.length - usedIds.length : entries.length;

  useEffect(() => () => {
    const context = audio.current;
    audio.current = null;
    closeAudio(context);
  }, []);

  function playSpinSound(durationMs: number) {
    if (!soundOn || typeof AudioContext === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    closeAudio(audio.current);
    const context = new AudioContext();
    audio.current = context;
    if (context.state === 'suspended') void context.resume().catch(() => {});
    const start = context.currentTime;
    for (let index = 0; index < 18; index++) {
      const progress = (index + 1) / 18;
      const time = 0.1 + (durationMs / 1000 - 0.35) * Math.pow(progress, 1.45);
      scheduleTone(context, start + time, 640 - index * 9, 0.035, 0.025, 'triangle');
    }
  }

  function playWinnerSound() {
    const context = audio.current;
    if (!soundOn || !context || context.state !== 'running') return;
    const start = context.currentTime;
    [523, 659, 784].forEach((frequency, index) => scheduleTone(context, start + index * 0.11, frequency, 0.3, 0.045, 'sine'));
  }

  async function createClassDraw() {
    setCreating(true);
    setError('');
    try {
      const response = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', title: 'Sorteio da turma', mode: 'wheel', optionSource: 'participants' }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Não foi possível criar a sala.');
      router.push(`/sala/${data.pin}`);
    } catch (issue) {
      setCreating(false);
      setError(issue instanceof Error ? issue.message : 'Tente criar a sala novamente.');
    }
  }

  function changeSound(enabled: boolean) {
    setSoundOn(enabled);
    if (!enabled && audio.current) {
      const context = audio.current;
      audio.current = null;
      closeAudio(context);
    }
  }

  function changeOptions(next: Option[]) {
    setOptions(next);
    setWheelOptions(next.map((option) => ({ ...option, label: option.label.trim() })).filter((option) => option.label));
    setUsedIds([]);
    setSelectedId(null);
    setWinner('');
    setError('');
  }

  function resetDraw() {
    setUsedIds([]);
    setWheelOptions(entries);
    setSelectedId(null);
    setWinner('');
    setError('');
  }

  function spin() {
    if (spinning) return;
    if (entries.length < 2) {
      setError('Escreva pelo menos duas opções para sortear.');
      return;
    }
    const available = withoutRepeat ? entries.filter((option) => !usedIds.includes(option.id)) : entries;
    if (available.length === 0) {
      setError('Todas as opções já foram sorteadas. Reinicie a lista para continuar.');
      return;
    }
    setError('');
    setWinner('');
    setWheelOptions(available);
    const chosen = available[available.length === 1 ? 0 : drawIndex(available.length)];
    setSelectedId(chosen.id);
    setStamp((current) => current + 1);
    setSpinning(true);
    setBoosts(0);
    playSpinSound(FREE_SPIN_DURATION_MS);
  }

  function pressHub() {
    if (!spinning) { spin(); return; }
    if (boosts >= MAX_BOOSTS) return;
    setBoosts(boosts + 1);
    playSpinSound(duration + 450);
  }

  function finishSpin() {
    const chosen = wheelOptions.find(option => option.id === selectedId);
    if (!spinning || !chosen) return;
    setWinner(chosen.label);
    if (withoutRepeat) setUsedIds(current => [...current, chosen.id]);
    setSpinning(false);
    playWinnerSound();
  }

  return <main className="page free-wheel-page">
    <section className="class-draw-entry">
      <div><h2>Sorteio da turma</h2><p>Cada aluno entra com o PIN e coloca o próprio nome na roleta.</p></div>
      <button className="button primary" type="button" disabled={creating || spinning} onClick={createClassDraw}>{creating ? 'Criando sala…' : 'Criar sorteio com PIN'}</button>
    </section>
    <div className="free-wheel-grid">
      <section className={`free-wheel-display${isFullscreen ? ' presenting' : ''}`} data-spinning={spinning} aria-label="Sorteio" ref={display}>
        <WheelSky animate={idleMotion || spinning} />
        <div className="row space-between wheel-controls">
          {isFullscreen ? <span className="projection-brand"><span aria-hidden="true">✳</span> spincraft</span> : <h1>Roleta livre</h1>}
          <button className="icon-button" ref={fullscreenButton} type="button" onClick={toggleFullscreen}>{isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}</button>
        </div>
        <PrizeWheel options={wheelOptions} result={selectedId} stamp={stamp} durationMs={duration} turns={10 + 3 * boosts}
          onStopped={finishSpin} marquee idleMotion={idleMotion} showLegend={false}>
          <button className="free-spin-hub" type="button" onClick={pressHub}
            disabled={spinning ? boosts >= MAX_BOOSTS : remainingCount === 0}
            aria-label={spinning ? 'Acelerar a roleta' : 'Girar pelo centro'}>
            <span aria-hidden="true">{spinning ? '»' : '↻'}</span>
            {spinning ? boosts >= MAX_BOOSTS ? 'Máximo' : 'Acelerar' : 'Girar'}
          </button>
        </PrizeWheel>
        <div className="wheel-command">
          {isFullscreen && <div className="projection-result" role="status">
            <span>{winner ? 'Resultado do sorteio' : `${wheelOptions.length} ${wheelOptions.length === 1 ? 'opção' : 'opções'} na roleta`}</span>
            <strong className={winner.length > 24 ? 'long-name' : undefined}>{winner || (spinning ? 'Girando…' : 'Roleta livre')}</strong>
          </div>}
          {isFullscreen && withoutRepeat && remainingCount === 0 ?
            <button className="button primary spin-button" type="button" onClick={resetDraw}>Reiniciar lista</button> :
            <button className="button primary spin-button" type="button" onClick={spin} disabled={spinning || (withoutRepeat && remainingCount === 0)}>{spinning ? 'Girando…' : isFullscreen && winner ? 'Girar novamente' : 'Girar roleta'}</button>}
          {error && <div className="notice error" role="alert">{error}</div>}
          {!isFullscreen && winner && <p className="wheel-last-result" role="status">Último resultado <strong>{winner}</strong></p>}
        </div>
        <div className="wheel-tools">
          <details className="wheel-disclosure">
            <summary>Editar opções ({options.length})</summary>
            <div className="wheel-editor stack">
              <p className="muted">Use de 2 a 16 opções.</p>
              {options.map((option, index) => <div className="option-row" key={option.id}>
                <input aria-label={`Cor da opção ${index + 1}`} type="color" value={option.color} disabled={spinning} onChange={(event) => changeOptions(options.map((item) => item.id === option.id ? { ...item, color: event.target.value } : item))}/>
                <label className="field"><span className="sr-only">Opção {index + 1}</span><input value={option.label} maxLength={70} disabled={spinning} onChange={(event) => changeOptions(options.map((item) => item.id === option.id ? { ...item, label: event.target.value } : item))} placeholder={`Opção ${index + 1}`}/></label>
                <button className="icon-button" type="button" disabled={spinning || options.length <= 2} onClick={() => changeOptions(options.filter((item) => item.id !== option.id))} aria-label={`Excluir opção ${index + 1}`}>Excluir</button>
              </div>)}
              <button className="button ghost" type="button" disabled={spinning || options.length >= 16} onClick={() => changeOptions([...options, { id: `option-${nextId.current++}`, label: '', color: colors[options.length % colors.length] }])}>Adicionar opção</button>
            </div>
          </details>
          <details className="wheel-disclosure">
            <summary>Ajustes</summary>
            <div className="wheel-editor stack">
              <label className="check"><input type="checkbox" checked={soundOn} disabled={spinning} onChange={(event) => changeSound(event.target.checked)}/>Som da roleta</label>
              <label className="check"><input type="checkbox" checked={idleMotion} onChange={event => setIdleMotion(event.target.checked)}/>Movimento em espera</label>
              <label className="check"><input type="checkbox" checked={withoutRepeat} disabled={spinning} onChange={(event) => { setWithoutRepeat(event.target.checked); resetDraw(); }}/>Não repetir vencedores</label>
            </div>
          </details>
          {withoutRepeat && usedIds.length > 0 && <details className="wheel-disclosure">
            <summary>Histórico ({usedIds.length}/{entries.length})</summary>
            <div className="wheel-editor stack">
              <ol className="draw-history">{usedIds.map((id) => <li key={id}>{entries.find((option) => option.id === id)?.label}</li>)}</ol>
              {remainingCount === 0 && <p>Todas as opções foram sorteadas.</p>}
              <button className="button ghost" type="button" disabled={spinning} onClick={resetDraw}>Reiniciar lista</button>
            </div>
          </details>}
        </div>
        {winner && <WinnerDialog key={stamp} winner={winner}
          nextLabel={withoutRepeat && remainingCount === 0 ? 'Reiniciar lista' : 'Girar novamente'}
          onNext={withoutRepeat && remainingCount === 0 ? resetDraw : spin} />}
      </section>
    </div>
  </main>;
}
