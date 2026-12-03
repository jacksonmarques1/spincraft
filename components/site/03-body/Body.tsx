'use client';

import Link from 'next/link';
import { useState } from 'react';
import { HeroWheel } from '../02-hero/HeroWheel';
import { galleryQuizzes, type GalleryQuizId } from '@/features/quiz/gallery-quizzes';
import './Body.css';

const categories = ['Todos', 'Jogos de desafios', 'Flashcards', 'Tecnologia', 'Quizzes', 'Roletas', 'Jornadas', 'Jogos de palavras'] as const;
type Category = typeof categories[number];

function quizCard(id: GalleryQuizId, caption: string) {
  const quiz = galleryQuizzes[id];
  return {
    id, title: quiz.title, caption, href: `/criar?modelo=${id}`,
    category: quiz.mode === 'quiz' ? 'Quizzes' : 'Roletas', technology: 'area' in quiz && quiz.area === 'tecnologia',
  };
}

const cards = [
  { id: 'operacoes', title: 'Oficina de sinais', caption: 'Matemática · Complete a operação', category: 'Jogos de desafios', href: '/jogos/operacoes' },
  { id: 'cofre', title: 'Cofre de símbolos', caption: 'Lógica · Descubra o código secreto', category: 'Jogos de desafios', href: '/jogos/cofre' },
  quizCard('matematica', 'Quiz · Matemática'),
  { id: 'flashcards', title: 'Estudar com flashcards', caption: 'Revisão · Perguntas e respostas', category: 'Flashcards', href: '/flashcards' },
  quizCard('software', 'Quiz · Tecnologia'),
  { id: 'jornada', title: 'Siga o caminho de uma gota', caption: 'Jornada · Meio ambiente', category: 'Jornadas', href: '/jornadas' },
  { id: 'roleta', title: 'Roleta livre', caption: 'Sorteio · Opções personalizáveis', category: 'Roletas', href: '/roleta' },
  quizCard('logica', 'Quiz · Tecnologia'),
  quizCard('ia', 'Quiz · Tecnologia'),
  quizCard('geografia', 'Quiz · Geografia'),
  { id: 'palavras', title: 'Giro das palavras', caption: 'Uma pista para adivinhar a palavra secreta', category: 'Jogos de palavras', href: '/palavras' },
  quizCard('agua', 'Quiz · Ciências'),
  quizCard('dados', 'Quiz · Tecnologia'),
];

function Poster({ id }: { id: string }) {
  switch (id) {
    case 'operacoes': return <b className="cover-signs">+ −<br/>× ÷</b>;
    case 'cofre': return <b className="cover-code">● ▲ ★</b>;
    case 'flashcards': return <b className="flashcard-cover">Flashcards</b>;
    case 'software': return <><span className="blueprint-blocks"><i/><i/><i/></span><b className="tech-title">Engenharia<br/>de software</b></>;
    case 'logica': return <><span className="logic-braces">{'{ }'}</span><b className="tech-title">Lógica de<br/>programação</b></>;
    case 'ia': return <><span className="study-dialog"><i/><i/></span><b className="tech-title">Estudar<br/>com IA</b></>;
    case 'dados': return <><span className="data-disks"><i/><i/><i/></span><b className="tech-title">Banco<br/>de dados</b></>;
    case 'matematica': return <><i className="math-note note-a">½</i><b className="math-title">Clube dos<br />números</b><i className="math-note note-b">×</i></>;
    case 'jornada': return <b className="river-title">O caminho<br />de uma gota</b>;
    case 'geografia': return <><i className="map-globe" /><b className="map-title">Expedição<br />pelo mundo</b></>;
    case 'palavras': return <div className="word-tiles">{['G','I','R','O'].map((letter) => <b key={letter}>{letter}</b>)}</div>;
    case 'agua': return <><i className="water-ring" /><b className="water-title">De onde<br />vem a água?</b></>;
    default: return null;
  }
}

export function Body() {
  const [category, setCategory] = useState<Category>('Todos');
  const visible = category === 'Todos' ? cards : cards.filter((card) => category === 'Tecnologia'
    ? 'technology' in card && card.technology : card.category === category);
  return (
    <section id="modelos" className="activity-catalog" aria-label="Galeria de atividades">
      <div className="catalog-controls">
        <h2 className="catalog-title">Explorar atividades</h2>
        <label className="catalog-picker"><span>Categoria</span>
          <select value={category} onChange={event => setCategory(event.target.value as Category)}>
            {categories.map(filter => <option key={filter} value={filter}>{filter === 'Todos' ? 'Todas' : filter}</option>)}
          </select>
        </label>
        <div className="catalog-filters" role="group" aria-label="Filtrar atividades">
          {categories.map((filter) => <button key={filter} type="button" aria-pressed={filter === category}
            onClick={() => setCategory(filter)}>{filter}</button>)}
        </div>
        <small role="status">{visible.length} {visible.length === 1 ? 'modelo' : 'modelos'}</small>
      </div>
      <div className="catalog-grid" key={category}>
        {visible.map((card) => <article className="model-card" key={card.id}>
          {card.id === 'roleta' ? <HeroWheel /> :
            <div className={`model-poster poster-${card.id}`} aria-hidden="true"><Poster id={card.id} /></div>}
          <div className="model-caption">
            <p>{card.caption}</p>
            <h3><Link href={card.href}>{card.title}</Link></h3>
          </div>
        </article>)}
      </div>
    </section>
  );
}
