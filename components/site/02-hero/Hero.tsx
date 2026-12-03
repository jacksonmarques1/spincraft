import Link from 'next/link';
import './Hero.css';

export function Hero() {
  return (
    <header className="gallery-intro">
      <h1>Como quer começar?</h1>
      <div>
        <p>Revise seu material, faça um simulado ou escolha uma atividade para jogar em grupo.</p>
        <nav className="gallery-actions" aria-label="Escolha como começar">
          <Link className="button primary" href="/estudar">
            <span className="start-art study-art" aria-hidden="true">✦</span>
            <span>Estudar por conta própria<small>Flashcards e simulados</small></span>
            <span className="start-arrow" aria-hidden="true">→</span>
          </Link>
          <Link className="button secondary" href="/criar">
            <span className="start-art group-art" aria-hidden="true">?</span>
            <span>Criar atividade<small>Quizzes e roletas para a turma</small></span>
            <span className="start-arrow" aria-hidden="true">→</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
