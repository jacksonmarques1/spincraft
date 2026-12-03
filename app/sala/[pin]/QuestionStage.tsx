import { useState } from 'react';
import { PrizeWheel, type WheelOption } from '@/features/wheel/PrizeWheel/PrizeWheel';

const spinDuration = 5500;

type DrawProps = {
  options: WheelOption[];
  result: string | null;
  startedAt: number | null;
  now: number;
  host: boolean;
  disabled: boolean;
  onSpin: () => void;
  onOpen: () => void;
};

export function DrawStage({ options, result, startedAt, now, host, disabled, onSpin, onOpen }: DrawProps) {
  const [duration] = useState(() => {
    if (!startedAt || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    return Math.max(0, spinDuration - (Date.now() - startedAt));
  });
  const spinning = result && startedAt && now < startedAt + spinDuration;
  const chosen = options.find(option => option.id === result);
  return <div className="quiz-draw">
    <h2 aria-live="polite">{spinning ? 'Sorteando o tema…' : chosen ? `Tema sorteado: ${chosen.label}` : 'Roleta de temas'}</h2>
    <div className="stage-wheel">
      <PrizeWheel options={options} result={result} durationMs={duration} showLegend={false} />
    </div>
    <ul className="topic-legend" aria-label="Temas na roleta">{options.map(option =>
      <li key={option.id}><i aria-hidden="true" style={{ backgroundColor: option.color }} />{option.label}</li>)}</ul>
    {host ? <button className="button primary" type="button" disabled={disabled || !!spinning} onClick={chosen ? onOpen : onSpin}>
      {spinning ? 'Girando…' : chosen ? 'Abrir pergunta do tema' : 'Sortear tema'}
    </button> : <p>{chosen && !spinning ? 'Aguarde o professor abrir a pergunta.' : 'Acompanhe o sorteio da turma.'}</p>}
  </div>;
}

export function QuestionStage({ round, total, prompt, topic, bonus }: {
  round: number; total: number; prompt: string; topic: string | null; bonus: boolean;
}) {
  return <header className="question-stage">
    <div className="stage-copy">
      <p className="stage-round">Rodada {round} de {total} · {topic}{bonus && ' · Bônus de 50 pontos'}</p>
      <h2 className={prompt.length > 180 ? 'long-prompt' : undefined}>{prompt}</h2>
    </div>
  </header>;
}
