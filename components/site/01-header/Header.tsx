'use client';

import Link from 'next/link';
import { Suspense, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import './Header.css';
import { ThemeSwitch } from '../ThemeSwitch';

const pages = [
  ['/', 'Início'], ['/estudar', 'Estudar'], ['/meus-estudos', 'Meus estudos'], ['/meus-quizzes', 'Meus quizzes'], ['/roleta', 'Roleta'], ['/criar', 'Criar atividade'],
] as const;

export function Header() {
  return <Suspense fallback={<HeaderBar pathname={null} />}><ActiveHeader /></Suspense>;
}

function ActiveHeader() {
  const pathname = usePathname();
  return <HeaderBar key={pathname} pathname={pathname} />;
}

function HeaderBar({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="site-header" id="topo" onKeyDown={event => {
      if (open && event.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
    }}>
      <Link className="brand" href="/" aria-label="Spincraft, início">
        <span className="spin-mark" aria-hidden="true" />spincraft
      </Link>
      <div className="mast-actions"><Link className="mast-join" href="/entrar" aria-current={pathname === '/entrar' ? 'page' : undefined}>
        Entrar com PIN
      </Link><ThemeSwitch /></div>
      <button ref={toggle} type="button" className="mast-toggle" disabled={pathname === null} aria-controls="mast-links" aria-expanded={open}
        onClick={() => setOpen(!open)}><span aria-hidden="true">{open ? '×' : '☰'}</span> Menu</button>
      <nav id="mast-links" className="mast-nav" aria-label="Navegação principal" data-open={open}>
        {pages.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)}
          aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
      </nav>
    </header>
  );
}
