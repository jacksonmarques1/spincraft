'use client';
import './QuestionEditor.css';

export type QuestionDraft = {
  topic?: string;
  kind: 'multiple' | 'boolean'; prompt: string; choices: string[]; correct: number;
  image: string; imageAlt: string; approved: boolean;
  source?: { name: string; id: string; attribution: string; url: string; generated?: boolean } | null;
};

export function QuestionEditor({ question, index, showTopic, onChange, onRemove, onApprove }: {
  question: QuestionDraft; index: number; showTopic: boolean; onChange: (update: Partial<QuestionDraft>) => void;
  onRemove: () => void; onApprove: () => void;
}) {
  return <div className="question-card">
    <div className="row space-between"><strong>Pergunta {index+1}</strong><button className="icon-button" type="button" onClick={onRemove}>Excluir</button></div>
    {showTopic && <label className="field">Tema na roleta<input maxLength={40} value={question.topic ?? ''} placeholder="Ex.: Frações" onChange={event => onChange({ topic: event.target.value })} /></label>}
    <label className="field">Tipo<select value={question.kind} onChange={(event) => onChange({ kind: event.target.value as QuestionDraft['kind'], choices: event.target.value === 'boolean' ? ['Verdadeiro','Falso'] : ['', '', '', ''], correct: 0 })}><option value="multiple">Múltipla escolha</option><option value="boolean">Verdadeiro ou falso</option></select></label>
    <label className="field">Enunciado<textarea value={question.prompt} maxLength={10000} onChange={(event) => onChange({ prompt: event.target.value })}/></label>
    <div className="choice-grid">{question.choices.map((choice,choiceIndex) => <label className="choice-edit" key={choiceIndex}><input type="radio" name={`correct-${index}`} checked={question.correct === choiceIndex} onChange={() => onChange({ correct: choiceIndex })} aria-label={`Alternativa ${choiceIndex+1} correta`}/>{question.kind === 'boolean' ? <span>{choice}</span> : <input type="text" value={choice} maxLength={2000} onChange={(event) => onChange({ choices: question.choices.map((item,position) => position === choiceIndex ? event.target.value : item) })} aria-label={`Alternativa ${choiceIndex+1}`} placeholder={`Alternativa ${choiceIndex+1}`}/>}</label>)}</div>
    <label className="field">URL de imagem HTTPS (opcional)<input value={question.image || ''} onChange={(event) => onChange({ image: event.target.value })} placeholder="https://..." /></label>
    {question.image && <label className="field">Descrição da imagem<input maxLength={4000} value={question.imageAlt || ''} onChange={(event) => onChange({ imageAlt: event.target.value })} placeholder="Descreva a imagem para quem não a vê"/></label>}
    {question.source && <div className="question-meta">Origem: {question.source.name} · {question.source.id || 'rascunho'}<br/>{question.source.attribution}{question.source.generated && <strong> · Conteúdo gerado por IA</strong>}{question.source.url && <p><a href={question.source.url} target="_blank" rel="noreferrer">Abrir material de referência</a></p>}</div>}
    {question.source && <button className="button secondary" type="button" onClick={onApprove}>{question.approved ? 'Aprovada ✓' : 'Aprovar após revisão'}</button>}
  </div>;
}
