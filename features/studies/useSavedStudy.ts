'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { readStudy, studyPrefix } from './storage';

type Props<T> = {
  kind: 'study' | 'flashcards';
  title: string;
  data: T;
  hasContent: boolean;
  restore: (value: unknown) => boolean;
};

export function useSavedStudy<T>({ kind, title, data, hasContent, restore }: Props<T>) {
  const id = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const serialized = JSON.stringify(data);
  const hydrate = useEffectEvent(() => {
    const requested = new URLSearchParams(window.location.search).get('estudo');
    try {
      if (requested) {
        const saved = readStudy(requested);
        if (!saved || saved.kind !== kind || !restore(saved.data)) {
          setMessage('Este estudo não está disponível neste navegador. Abra Meus estudos para escolher outro.');
          return;
        }
        id.current = requested;
      }
      setReady(true);
    } catch { setMessage('Não foi possível abrir os estudos salvos neste navegador.'); }
  });
  // Restore browser-only storage after hydration, before allowing any writes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { hydrate(); }, []);

  useEffect(() => {
    if (!ready || !hasContent) return;
    try {
      const nextId = id.current || crypto.randomUUID();
      localStorage.setItem(studyPrefix + nextId, JSON.stringify({
        version: 1, kind, title, updatedAt: new Date().toISOString(), data: JSON.parse(serialized),
      }));
      id.current = nextId;
      const url = new URL(window.location.href);
      url.searchParams.set('estudo', nextId);
      window.history.replaceState(window.history.state, '', url);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMessage('Salvo neste navegador');
    } catch {
      setMessage('Não foi possível salvar. O navegador pode estar sem espaço ou com o armazenamento bloqueado.');
    }
  }, [ready, hasContent, kind, title, serialized]);
  return message;
}
