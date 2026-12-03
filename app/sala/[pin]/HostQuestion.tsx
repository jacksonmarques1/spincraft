import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { ThemeSwitch } from '@/components/site/ThemeSwitch';

type Props = {
  number: number; total: number; prompt: string; illustration: ReactNode; choices: string[];
  result: ReactNode; revealed: boolean; ranking: boolean; children: ReactNode; roundAction: ReactNode; remaining:number;
  animated: boolean; onAnimationChange: (value:boolean) => void;
};

export function HostQuestion({number,total,prompt,illustration,choices,result,revealed,ranking,
  animated,onAnimationChange,children,roundAction,remaining}:Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const paragraphs = prompt.trim().split(/\n+/).filter(Boolean);
  const lead = paragraphs.pop() || prompt;
  useEffect(() => {
    heading.current?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
    return () => clearTimeout(hoverTimer.current);
  }, []);
  useEffect(() => { drawer.current?.close(); }, [revealed,ranking]);
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element || revealed) return;
    let active = true;
    function fit() {
      if (!element || !active) return;
      element.style.removeProperty('--fit');
      if (innerWidth < 768) return;
      const top = element.getBoundingClientRect().top + scrollY;
      const space = innerHeight - top - parseFloat(getComputedStyle(element.parentElement!).paddingBottom);
      for (let factor = .96; factor >= .72 && element.offsetHeight > space; factor -= .04)
        element.style.setProperty('--fit',String(factor));
    }
    fit();
    void document.fonts.ready.then(fit);
    const picture = element.querySelector('.question-image');
    picture?.addEventListener('load',fit);
    window.addEventListener('resize',fit);
    return () => {active=false;picture?.removeEventListener('load',fit);window.removeEventListener('resize',fit);};
  },[prompt,revealed]);
  function openDrawer() {
    clearTimeout(hoverTimer.current);
    if (!drawer.current?.open) drawer.current?.showModal();
    trigger.current?.setAttribute('aria-expanded','true');
  }

  return <section ref={stage} className="host-question">
    <div className="host-orbits" aria-hidden="true" data-moving={animated}/>
    <header className="host-question-bar"><span className="host-question-number">Pergunta {number} de {total}
      {!revealed && <span className="host-timer" role="timer" aria-label="Tempo restante"> · {remaining} s</span>}</span>
      {roundAction}<ThemeSwitch/>
    </header>
    <div className="host-prompt" data-illustrated={Boolean(illustration)}>
      <div className="host-text">{paragraphs.map((text,i)=><p key={i}>{text}</p>)}
        <h1 ref={heading} tabIndex={-1} className={lead.length > 180 ? 'long-prompt' : undefined}>{lead}</h1></div>
      {illustration && <div className="host-illustration">{illustration}</div>}
    </div>
    {result || <ol className="host-choices" aria-label="Alternativas">{choices.map((choice,i)=>
      <li key={i}><span aria-hidden="true">{String.fromCharCode(65+i)}</span>{choice}</li>)}</ol>}
    <button ref={trigger} type="button" className="room-edge" aria-label="Abrir painel da rodada" title="Painel da rodada"
      aria-haspopup="dialog" aria-controls="room-drawer" aria-expanded="false" onClick={openDrawer}
      onPointerEnter={e=>{if(e.pointerType==='mouse' && matchMedia('(hover:hover)').matches) hoverTimer.current=setTimeout(openDrawer,350);}}
      onPointerLeave={()=>clearTimeout(hoverTimer.current)}><span/></button>
    <dialog id="room-drawer" ref={drawer} className="room-drawer" aria-labelledby="drawer-heading"
      onClose={()=>{trigger.current?.setAttribute('aria-expanded','false');trigger.current?.focus({preventScroll:true});}}
      onClick={e=>{if(e.target===drawer.current && e.clientX < drawer.current.getBoundingClientRect().left) drawer.current.close();}}>
      <header><h2 id="drawer-heading">Painel da rodada</h2><button type="button" className="drawer-close" aria-label="Fechar painel" onClick={()=>drawer.current?.close()}><span/></button></header>
      {children}
      <details><summary>Configurações da tela</summary><label className="check"><input type="checkbox" checked={animated} onChange={e=>onAnimationChange(e.target.checked)}/>Animar fundo da apresentação</label></details>
    </dialog>
  </section>;
}
