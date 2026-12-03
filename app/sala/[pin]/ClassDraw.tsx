'use client';

import { useState } from 'react';
import { WheelSky } from '@/features/wheel/WheelSky';
import { WinnerDialog } from '@/features/wheel/WinnerDialog';
import { PrizeWheel, type WheelOption } from '@/features/wheel/PrizeWheel/PrizeWheel';
import { useWheelPresentation } from '@/features/wheel/useWheelPresentation';
import { JoinQr } from './JoinQr';
import '../../roleta/Roleta.css';

type Props = {
  pin: string; host: boolean; options: WheelOption[]; count: number; winner: string | null;
  result: string | null; openedAt: number | null; now: number; busy: boolean; ended: boolean;
  onSpin: () => void; joinUrl: string | null;
};

function DrawDisc({ options, result, openedAt }: Pick<Props, 'options' | 'result' | 'openedAt'>) {
  const [duration] = useState(() => openedAt && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? Math.max(0, 5200 - (Date.now() - openedAt)) : 0);
  return <PrizeWheel options={options} result={result} stamp={openedAt ?? 0} durationMs={duration} marquee showLegend={false} />;
}

export function ClassDraw({ pin, host, options, count, winner, result, openedAt, now, busy, ended, onSpin, joinUrl }: Props) {
  const { display, isFullscreen, fullscreenButton, toggleFullscreen } = useWheelPresentation();
  const spinning = !!openedAt && now < openedAt + 5200 && !ended;
  return <section ref={display} className={`free-wheel-display${isFullscreen ? ' presenting' : ''}`} data-spinning={spinning} aria-label="Sorteio dos alunos">
    <WheelSky />
    <div className="row space-between wheel-controls">
      <strong className="projection-brand">PIN {pin}</strong>
      <button type="button" className="icon-button" ref={fullscreenButton} onClick={toggleFullscreen}>{isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}</button>
    </div>
    {isFullscreen && host && !ended && joinUrl && <JoinQr url={joinUrl} pin={pin} projection />}
    {options.length ? <DrawDisc key={`${openedAt}-${options.length}`} options={options} result={result} openedAt={openedAt} /> :
      <div className="roster-empty"><strong>Aguardando a turma</strong><span>Entre com o PIN e escreva seu nome.</span></div>}
    <div className="wheel-command">
      <div className="projection-result" role="status">
        <span>{count} {count === 1 ? 'aluno na sala' : 'alunos na sala'}</span>
        <strong>{spinning ? 'Sorteando…' : winner ? `Sorteado: ${winner}` : 'Sorteio de nomes'}</strong>
      </div>
      {host && !ended && <button className="button primary spin-button" type="button" disabled={!count || spinning || busy} onClick={onSpin}>
        {spinning ? 'Girando…' : 'Sortear nome'}
      </button>}
      {!host && !ended && !result && <p className="roster-caption">Você já está no sorteio. Aguarde o professor girar.</p>}
      {ended && <strong>Sorteio encerrado</strong>}
    </div>
    {winner && !spinning && !ended && <WinnerDialog key={openedAt} winner={winner}
      nextLabel="Sortear outro nome" onNext={host && !busy ? onSpin : undefined} />}
  </section>;
}
