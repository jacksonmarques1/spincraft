# Spincraft

**Quizzes ao vivo, roletas e ferramentas de estudo individual.**

O Spincraft nasceu de uma roleta para sorteios em sala. A ideia evoluiu para uma plataforma em que cada participante pode responder pelo celular, enquanto quem conduz a atividade acompanha as escolhas do grupo e identifica o que vale revisar.

![Identidade visual do Spincraft com a roleta do projeto](public/social/spincraft-preview-v1.png)

[Apresentação do projeto](https://spincraft-apresentacao.vercel.app/) · [Guia de publicação no Dokploy](docs/deploy.md)

## Funcionalidades

| Recurso | Como funciona |
| --- | --- |
| Quiz ao vivo | O anfitrião abre a sala e compartilha o PIN ou QR Code. A turma responde pelo celular e acompanha o gabarito, a distribuição das respostas e o ranking. |
| Roleta | Sorteia opções livres, participantes da sala ou o tema da próxima pergunta. |
| Estudo individual | Oferece flashcards e simulados a partir de um tema ou material de estudo. O progresso individual fica no navegador. |
| Criação de atividades | Permite escrever perguntas, partir de modelos prontos e revisar sugestões geradas pelo Gemini quando a integração está configurada. |
| Resultados | Reúne respostas e pontuações da sala para ajudar o anfitrião a identificar dúvidas recorrentes. |

## Arquitetura

O servidor Node.js em [`server.mjs`](server.mjs) atende as páginas Next.js, a API e as conexões Socket.IO pela mesma porta. A interface usa React e TypeScript. O servidor controla o prazo da rodada, valida as respostas e atualiza o estado da sala. O SQLite persiste as salas, os participantes e os votos. No Dokploy, o banco fica em um volume dedicado, montado em `/app/data`.

## Estrutura do repositório

| Pasta | Conteúdo |
| --- | --- |
| [`app/`](app/) | Páginas da aplicação e rotas HTTP do Next.js. A API fica em [`app/api/`](app/api/) e a sala do quiz em [`app/sala/[pin]/`](app/sala/%5Bpin%5D/). |
| [`components/`](components/) | Componentes compartilhados do site, como cabeçalho, rodapé e seletor de tema. |
| [`features/`](features/) | Regras e componentes de quiz, salas, roleta, estudos, jogos, relatórios e integrações de conteúdo e IA. |
| [`lib/`](lib/) | Utilitários de validação, respostas HTTP e composição dos links de entrada das salas. |
| [`migrations/`](migrations/) | Scripts SQL executados na inicialização para criar e atualizar o esquema do SQLite. |
| [`public/`](public/) | Imagens, capas, fontes e vídeo servidos diretamente pelo site. |
| [`styles/`](styles/) | Estilos-base, temas, regras responsivas e fontes da interface. |
| [`tests/`](tests/) | Testes automatizados de regras e integrações, além de um roteiro de verificação HTTP. |
| [`licenses/`](licenses/) | Avisos de licença de componentes de terceiros. |
| [`docs/`](docs/) | Instruções de publicação, persistência e restauração do banco no Dokploy. |

Os arquivos [`Dockerfile`](Dockerfile) e [`compose.yaml`](compose.yaml) definem, respectivamente, a imagem de produção e o serviço com o volume do SQLite.

## Desenvolvimento local

Use **Node.js 24** e **pnpm 11.15.1**.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abra [localhost:3000](http://localhost:3000). Para habilitar integrações, use [`.env.example`](.env.example) como referência e preencha as chaves em `.env.local`. O aplicativo cria o banco local em `data/spincraft.sqlite` na primeira inicialização.

| Comando | Finalidade |
| --- | --- |
| `pnpm test` | Executa os testes automatizados. |
| `pnpm lint` | Analisa o código com ESLint. |
| `pnpm build` | Compila a aplicação para produção. |
| `pnpm start` | Inicia o servidor após a compilação. |

## Produção no Dokploy

O recurso **Compose** usa a branch `main`, o caminho `./compose.yaml`, o serviço `spincraft` e a porta interna `3000`. Consulte as instruções de configuração do domínio, variáveis de ambiente e migração do SQLite. [Guia de publicação](docs/deploy.md)
