'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import './Jornadas.css';

const steps = [
  {
    title: 'Missão',
    heading: 'Siga o caminho de uma gota',
    description: 'De onde vem a água da torneira? Para onde ela vai depois do ralo? Nesta jornada você vai seguir esse percurso e pensar em uma ação para cuidar da água na sua escola.',
  },
  {
    title: 'Da fonte à torneira',
    heading: 'Como a água chega à escola?',
    description: 'A água pode ser captada em rios, reservatórios ou poços. Onde há rede de abastecimento, ela passa por tratamento antes de ser distribuída até as torneiras.',
    question: {
      prompt: 'Qual é a finalidade de tratar a água antes da distribuição?',
      options: ['Aumentar a quantidade de água', 'Tornar a água adequada para consumo', 'Transformar a água em esgoto'],
      correct: 1,
      hint: 'Pense no que precisa acontecer antes de a água poder ser bebida.',
    },
  },
  {
    title: 'Depois do ralo',
    heading: 'O caminho continua depois do uso',
    description: 'Onde há coleta de esgoto, a água usada segue pela rede até uma estação. O tratamento do esgoto reduz a poluição antes que a água tratada seja devolvida ao ambiente.',
    question: {
      prompt: 'Onde o esgoto coletado pode ser tratado?',
      options: ['Na caixa-d’água da escola', 'Na calha do telhado', 'Na estação de tratamento de esgoto'],
      correct: 2,
      hint: 'A água que chega e a água que sai passam por tratamentos com objetivos diferentes.',
    },
  },
  {
    title: 'Investigação',
    heading: 'Procure uma pista na escola',
    description: 'Pense em um local como o banheiro, o bebedouro ou a cozinha. Observe como a água é utilizada ali ou descreva algo que você gostaria de investigar.',
    writing: 'Onde você observou o uso da água e o que chamou sua atenção?',
  },
  {
    title: 'Desafio final',
    heading: 'Proponha uma ação para sua turma',
    description: 'Use a sua observação para propor uma mudança que reduza o desperdício ou ajude a evitar a poluição. Escolha algo que a turma possa colocar em prática.',
    writing: 'Qual ação você sugere e como ela ajudaria?',
  },
];

const storageKey = 'spincraft:journey:water:v1';
const trailStops = [
  { x: 14, y: 28 }, { x: 42, y: 19 }, { x: 78, y: 39 }, { x: 58, y: 68 }, { x: 22, y: 78 },
];
const trailCurves = ['C 23 12, 29 31,', 'C 60 1, 57 49,', 'C 88 58, 65 48,', 'C 48 90, 39 59,'];
const progressEvent = 'spincraft:journey-progress';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(progressEvent, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(progressEvent, onChange);
  };
}

function getStoredProgress() {
  try {
    return localStorage.getItem(storageKey) ?? '[]';
  } catch {
    return '[]';
  }
}

function parseProgress(raw: string): string[] {
  try {
    const entries: unknown = JSON.parse(raw);
    if (Array.isArray(entries) && entries.length <= steps.length && entries.every((item) => typeof item === 'string')) {
      return entries;
    }
  } catch {
    return [];
  }
  return [];
}

export default function JourneysPage() {
  const stored = useSyncExternalStore(subscribe, getStoredProgress, () => '[]');
  const [sessionProgress, setSessionProgress] = useState<string[] | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [choice, setChoice] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const progress = sessionProgress ?? parseProgress(stored);
  const done = progress.length === steps.length;
  const index = Math.min(active ?? progress.length, progress.length);
  const step = steps[index];
  const completed = index < progress.length;

  function navigate(next: number | null) {
    setActive(next);
    setChoice(null);
    setDraft('');
    setFeedback('');
    requestAnimationFrame(() => heading.current?.focus());
  }

  function save(entries: string[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      setSessionProgress(null);
      window.dispatchEvent(new Event(progressEvent));
    } catch {
      setSessionProgress(entries);
    }
  }

  function complete() {
    if (!step || completed) return;
    if (step.question && choice !== step.question.correct) {
      setFeedback(step.question.hint);
      return;
    }
    if (step.writing && !draft.trim()) {
      setFeedback('Escreva sua resposta para concluir esta etapa.');
      return;
    }
    save([...progress, draft.trim()]);
    navigate(null);
  }

  return (
    <main className="page journey-page">
      <header className="journey-hero">
        <div>
          <h1>O caminho da água</h1>
          <p>Da fonte até a escola e de volta ao ambiente.</p>
        </div>
        <div className="journey-progress">
          <label htmlFor="water-progress">{progress.length} de {steps.length} etapas concluídas</label>
          <progress id="water-progress" max={steps.length} value={progress.length}/>
        </div>
      </header>

      <div className="journey-layout">
        <nav className="journey-atlas" aria-label="Mapa da trilha do caminho da água">
          <svg className="journey-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {trailCurves.map((curve, i) => {
              const start = trailStops[i], end = trailStops[i + 1];
              const d = `M ${start.x} ${start.y} ${curve} ${end.x} ${end.y}`;
              return <g key={curve} className={i < progress.length ? 'walked' : undefined}>
                <path className="trail-underlay" d={d} /><path className="trail-line" d={d} />
              </g>;
            })}
          </svg>
          <ol className="journey-map">
            {steps.map((item, position) => (
              <li key={item.title} style={{ left: `${trailStops[position].x}%`, top: `${trailStops[position].y}%` }}>
                <button
                  className="journey-node"
                  type="button"
                  disabled={position > progress.length}
                  data-complete={position < progress.length}
                  aria-label={`Etapa ${position + 1}, ${item.title}, ${position < progress.length ? 'concluída' : position === progress.length ? 'disponível' : 'bloqueada'}`}
                  aria-current={position === index ? 'step' : undefined}
                  onClick={() => navigate(position)}
                >
                  <span className="journey-stop" aria-hidden="true">{position < progress.length ? '✓' : position + 1}</span>
                  <span className="journey-place">{item.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <section className="panel stack journey-task" aria-labelledby="journey-task-heading">
          {step ? (
            <>
              <div>
                <h2 id="journey-task-heading" ref={heading} tabIndex={-1}>{step.heading}</h2>
                <p>{step.description}</p>
              </div>
              {step.question ? (
                <fieldset className="journey-options" disabled={completed}>
                  <legend>{step.question.prompt}</legend>
                  {step.question.options.map((option, optionIndex) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="journey-answer"
                        checked={(completed ? step.question?.correct : choice) === optionIndex}
                        onChange={() => { setChoice(optionIndex); setFeedback(''); }}
                      />
                      {option}
                    </label>
                  ))}
                </fieldset>
              ) : null}
              {step.writing ? (
                <label className="field">
                  {step.writing}
                  <textarea
                    value={completed ? progress[index] : draft}
                    maxLength={1200}
                    readOnly={completed}
                    onChange={(event) => { setDraft(event.target.value); setFeedback(''); }}
                  />
                </label>
              ) : null}
              {feedback ? <p className="notice warning" role="status">{feedback}</p> : null}
              <div className="row">
                {completed ? (
                  <button className="button secondary" type="button" onClick={() => navigate(index + 1)}>
                    {index === steps.length - 1 ? 'Ver conclusão' : 'Próxima etapa'}
                  </button>
                ) : (
                  <button
                    className="button primary"
                    type="button"
                    disabled={Boolean(step.question && choice === null)}
                    onClick={complete}
                  >
                    {index === 0 ? 'Começar jornada' : step.question ? 'Conferir resposta' : 'Salvar e avançar'}
                  </button>
                )}
                {done && index < steps.length - 1 ? <button className="button ghost" type="button" onClick={() => navigate(null)}>Voltar à conclusão</button> : null}
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 id="journey-task-heading" ref={heading} tabIndex={-1}>Jornada concluída!</h2>
                <p>Compartilhe sua proposta com a turma e combinem como colocá-la em prática.</p>
              </div>
              <blockquote className="journey-proposal">{progress[steps.length - 1]}</blockquote>
              <div className="row">
                <button className="button secondary" type="button" onClick={() => navigate(steps.length - 1)}>Rever minha proposta</button>
                <button className="button ghost" type="button" onClick={() => {
                  if (window.confirm('Apagar as respostas e recomeçar a jornada?')) {
                    save([]);
                    navigate(null);
                  }
                }}>Recomeçar jornada</button>
              </div>
            </>
          )}
          <p className="journey-storage muted" role="status">{sessionProgress === null ? 'O progresso fica salvo neste navegador.' : 'Não foi possível salvar no navegador. Mantenha esta página aberta para continuar.'}</p>
        </section>
      </div>
    </main>
  );
}
