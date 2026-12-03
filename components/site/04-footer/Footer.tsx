import Link from 'next/link';
import packageInfo from '../../../package.json';
import './Footer.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-layout">
        <div className="footer-signature">
          <Link className="footer-brand" href="/" aria-label="Spincraft, início">
            <span className="spin-mark" aria-hidden="true" />spincraft
          </Link>
          <p>Aprender em movimento.</p>
        </div>
        <nav aria-label="Estudos no rodapé">
          <h2>Para estudar</h2>
          <Link href="/estudar">Estudar por conta própria</Link>
          <Link href="/meus-estudos">Meus estudos</Link>
          <Link href="/flashcards">Flashcards</Link>
          <Link href="/jornadas">Jornadas de estudo</Link>
        </nav>
        <nav aria-label="Atividades em grupo no rodapé">
          <h2>Para jogar em grupo</h2>
          <Link href="/criar">Criar atividade</Link>
          <Link href="/entrar">Entrar com PIN</Link>
          <Link href="/roleta">Roleta livre</Link>
          <Link href="/palavras">Giro das palavras</Link>
        </nav>
      </div>
      <div className="footer-base"><span>Spincraft · Versão {packageInfo.version}</span>
        <a href="#topo">Voltar ao topo <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}
