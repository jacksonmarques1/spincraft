'use client';

import { useEffect, useRef } from 'react';

type Props = { winner: string; nextLabel?: string; onNext?: () => void };

export function WinnerDialog({ winner, nextLabel, onNext }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const card = dialog.current;
    if (card && !card.open) card.showModal();
    return () => card?.close();
  }, []);

  return (
    <dialog className="winner-dialog" ref={dialog} aria-label="Resultado do sorteio">
      <div className="winner-dialog-content">
        <div className="draw-confetti" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <span key={index}/>)}</div>
        <span className="winner-dialog-spark" aria-hidden="true">✳</span>
        <span className="winner-dialog-label">A roleta escolheu</span>
        <strong>{winner}</strong>
        <div className="row winner-dialog-actions">
          <button className="button secondary" type="button" onClick={() => dialog.current?.close()}>Fechar</button>
          {onNext && <button className="button primary" type="button" onClick={onNext}>{nextLabel}</button>}
        </div>
      </div>
    </dialog>
  );
}
