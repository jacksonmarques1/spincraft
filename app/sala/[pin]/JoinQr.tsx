'use client';

import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import './JoinQr.css';

export function JoinQr({ url, pin, projection = false }: { url: string; pin: string; projection?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const code = <QRCodeSVG value={url} level="M" marginSize={4} size={420}
    bgColor="#ffffff" fgColor="#10201f" title="QR Code para entrar na sala" />;

  return <div className={projection ? 'join-qr join-qr-projected' : 'join-qr'}>
    <button className="join-qr-trigger" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      {code}<span>Ampliar QR Code</span>
    </button>
    <dialog className="join-qr-dialog" ref={dialog} aria-label="Entrada da turma por QR Code">
      <div className="join-qr-poster">
        <h2>Entre na sala</h2>
        <p>Aponte a câmera do celular e digite seu nome.</p>
        {code}
        <strong>PIN {pin}</strong>
        <button className="button secondary" type="button" onClick={() => dialog.current?.close()}>Fechar QR Code</button>
      </div>
    </dialog>
  </div>;
}
