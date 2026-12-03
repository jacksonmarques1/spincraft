import { templateTopic } from './topics.mjs';
import { classroomQuestions } from './classroom-quiz';
import type { QuestionDraft } from './QuestionEditor/QuestionEditor';

type QuizTemplate = {
  title: string;
  mode: 'quiz' | 'wheel-quiz';
  area?: 'tecnologia';
  questions: () => QuestionDraft[];
};

function multiple(prompt: string, choices: string[], correct: number): QuestionDraft {
  return { kind: 'multiple', topic: templateTopic(prompt), prompt, choices, correct, image: '', imageAlt: '', approved: true };
}

export const galleryQuizzes = {
  software: {
    title: 'Engenharia de software', area: 'tecnologia', mode: 'quiz',
    questions: () => [
      multiple('A biblioteca pediu um aplicativo “fácil de usar”. Qual é o melhor primeiro passo para a equipe?', ['Escolher a cor da tela inicial', 'Observar um empréstimo e conversar com quem atende', 'Programar todas as telas de uma vez', 'Comprar mais espaço no servidor'], 1),
      multiple('O requisito diz que um livro já emprestado não pode ser reservado para retirada imediata. Qual teste verifica essa regra?', ['Abrir o catálogo em dois celulares', 'Contar os livros cadastrados', 'Tentar retirar um livro marcado como emprestado', 'Trocar a foto da capa'], 2),
      multiple('Duas pessoas precisam alterar o mesmo projeto. Para que serve o controle de versão?', ['Registrar mudanças e combinar as contribuições', 'Garantir que nunca existam erros', 'Substituir os testes de uso', 'Escolher os requisitos automaticamente'], 0),
      multiple('Depois de uma atualização, uma devolução deixou de funcionar. Que teste ajuda a perceber isso nas próximas versões?', ['Medir o tamanho do ícone', 'Comparar as cores dos botões', 'Contar linhas de código', 'Repetir automaticamente o fluxo de devolução'], 3),
    ],
  },
  logica: {
    title: 'Lógica de programação', area: 'tecnologia', mode: 'quiz',
    questions: () => [
      multiple('Um contador começa em 2. Um laço soma 3 ao contador a cada volta. Quanto vale depois de quatro voltas?', ['8', '11', '14', '24'], 2),
      multiple('A inscrição exige idade de pelo menos 12 anos E autorização. Quem atende às duas condições?', ['Uma pessoa de 11 anos com autorização', 'Uma pessoa de 12 anos com autorização', 'Uma pessoa de 13 anos sem autorização', 'Uma pessoa de 10 anos sem autorização'], 1),
      multiple('Uma lista começa no índice 0 e contém [8, 5, 2]. Qual valor está no índice 1?', ['8', '1', '2', '5'], 3),
      multiple('Um algoritmo deve achar o maior valor entre números que podem ser negativos. Para uma lista não vazia, com qual valor é seguro iniciar o maior?', ['Com o primeiro número da lista', 'Sempre com zero', 'Com a quantidade de elementos', 'Sempre com um'], 0),
    ],
  },
  ia: {
    title: 'Estudar com IA', area: 'tecnologia', mode: 'quiz',
    questions: () => [
      multiple('Você quer usar IA para treinar frações. Qual pedido permite verificar o que você aprendeu?', ['Escreva meu trabalho inteiro', 'Diga apenas o gabarito', 'Repita o título do capítulo', 'Proponha um problema, espere minha tentativa e depois dê uma pista'], 3),
      multiple('A IA citou um artigo para explicar um fenômeno. Como usar essa referência em um trabalho?', ['Copiar a citação se o texto parecer convincente', 'Localizar o artigo e conferir se ele sustenta a explicação', 'Trocar o nome do autor', 'Usar a primeira frase como prova'], 1),
      multiple('Para estudar médias com uma ferramenta online, que dados você pode fornecer sem expor sua turma?', ['Uma foto do boletim de cada colega', 'A lista de nomes e notas da escola', 'Uma tabela inventada com valores fictícios', 'Uma conversa privada da turma'], 2),
      multiple('A explicação da IA diverge do material da aula. Qual ação ajuda a entender a diferença?', ['Comparar as hipóteses e verificar cada etapa com o material', 'Aceitar a resposta mais longa', 'Pedir que a IA apenas confirme a si mesma', 'Ignorar as duas explicações'], 0),
    ],
  },
  dados: {
    title: 'Banco de dados', area: 'tecnologia', mode: 'quiz',
    questions: () => [
      multiple('Duas alunas têm o mesmo nome. Que campo é mais adequado para distinguir seus registros?', ['Primeiro nome', 'Bairro', 'Turma atual', 'Matrícula única'], 3),
      multiple('Um livro aparece em vários empréstimos ao longo do ano. Como associar cada empréstimo ao livro correto?', ['Copiar a foto da capa para cada registro', 'Guardar o identificador do livro no empréstimo', 'Usar a data como título', 'Criar uma tabela por dia'], 1),
      multiple('Você quer listar somente livros de ciências. Qual operação seleciona as linhas desejadas?', ['Ordenar todos os títulos', 'Excluir as outras categorias', 'Filtrar pela categoria Ciências', 'Contar todas as páginas'], 2),
      multiple('Qual consulta ajuda a descobrir a categoria mais emprestada neste mês?', ['Filtrar o mês, agrupar por categoria e contar os empréstimos', 'Ordenar os autores em ordem alfabética', 'Somar o número de páginas de todos os livros', 'Listar todos os cadastros de leitores'], 0),
    ],
  },
  matematica: {
    title: 'Clube dos números', mode: 'quiz',
    questions: () => [
      multiple('Uma turma organizou 6 equipes de 4 estudantes. Quantos estudantes participaram?', ['10', '18', '24', '30'], 2),
      multiple('Qual fração representa a mesma quantidade que metade de uma pizza?', ['2/4', '1/4', '3/4', '2/3'], 0),
      multiple('Qual é o próximo número da sequência 3, 6, 12, 24?', ['27', '36', '42', '48'], 3),
    ],
  },
  geografia: {
    title: 'Expedição pelo mundo', mode: 'quiz',
    questions: () => [
      multiple('Qual oceano banha a costa brasileira?', ['Índico', 'Atlântico', 'Pacífico', 'Ártico'], 1),
      multiple('Qual linha imaginária divide a Terra em hemisférios Norte e Sul?', ['Meridiano de Greenwich', 'Trópico de Câncer', 'Linha do Equador', 'Trópico de Capricórnio'], 2),
      multiple('Em um mapa, onde você consulta o significado das cores e dos símbolos?', ['Na escala', 'Na legenda', 'No título', 'Na rosa dos ventos'], 1),
    ],
  },
  agua: { title: 'O caminho da água', mode: 'quiz', questions: classroomQuestions },
  palavras: {
    title: 'Giro das palavras', mode: 'wheel-quiz',
    questions: () => [
      multiple('Qual destas palavras é um verbo?', ['Janela', 'Azul', 'Cantar', 'Ontem'], 2),
      multiple('Qual palavra tem sentido oposto a “aproximar”?', ['Afastar', 'Chegar', 'Reunir', 'Juntar'], 0),
      multiple('Em “O rio atravessa a cidade”, qual palavra nomeia a ação?', ['Rio', 'Atravessa', 'A', 'Cidade'], 1),
    ],
  },
} satisfies Record<string, QuizTemplate>;

export type GalleryQuizId = keyof typeof galleryQuizzes;
export function getGalleryQuiz(id: string | null): QuizTemplate | undefined {
  if (id && Object.hasOwn(galleryQuizzes, id)) return galleryQuizzes[id as GalleryQuizId];
}
