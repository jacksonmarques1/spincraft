# Spincraft no Dokploy

O projeto contém a aplicação completa. O processo iniciado por `server.mjs` atende as páginas Next.js, a API e as conexões Socket.IO na porta 3000. O SQLite grava as salas e respostas em um volume persistente. Os estudos individuais salvos no navegador dependem do endereço usado pelo estudante.

## Dentro do seu projeto

~~~text
Projects → Spincraft → ambiente escolhido (por exemplo, Production)
  Docker Compose: site
    Serviço: spincraft        interface, API e salas ao vivo
    Volume: dados             montado em /app/data
      spincraft.sqlite        banco criado na primeira inicialização
~~~

## Publicar pelo GitHub

1. Extraia o ZIP no computador e crie um repositório privado no GitHub. Pelo navegador, abra **Add file → Upload files** e arraste primeiro a pasta `app` inteira. Confirme em **Commit changes**. No segundo envio, arraste as demais pastas e os arquivos da raiz. Inclua os arquivos de configuração com ponto inicial. O primeiro lote tem 41 arquivos e o segundo, 77. Ao terminar, `app/`, `public/`, `compose.yaml`, `Dockerfile` e `package.json` devem aparecer diretamente na raiz do repositório.
2. No Dokploy, autorize o provedor GitHub a acessar esse repositório. Entre no projeto **Spincraft** que você já criou, selecione o ambiente e crie um recurso **Docker Compose** chamado **site**. Se houver uma escolha entre Compose e Stack, selecione **Docker Compose**.
3. Em **General / Source**, escolha GitHub, o repositório e a branch que você publicou. No caminho do Compose, informe **./compose.yaml**. Salve. O Dockerfile instala a versão de pnpm do projeto e usa o arquivo de versões fixadas para instalar as dependências e compilar o site. A VPS precisa de acesso aos registros de pacotes e de imagens.
4. Em **Environment**, cadastre uma nova `GEMINI_API_KEY` se for usar o Gemini. Os outros provedores são opcionais. Para uma instalação nova, o volume padrão é `spincraft-dokploy-dados`. Uma segunda instalação de teste no mesmo servidor deve usar um nome próprio em `SPINCRAFT_VOLUME`. Use uma instância da aplicação por arquivo SQLite.
5. Em **Domains**, adicione um endereço de teste que aponte para a VPS. Use serviço **spincraft**, porta interna **3000** e HTTPS. Salve e clique em **Deploy**. O Dokploy configura o roteamento durante o deploy. Se a instalação receber um erro de permissão de escrita, confira o proprietário do diretório de dados; o processo roda como o usuário `node`.
6. Confira **Deployments** e **Logs** do recurso. No endereço HTTPS, abra uma sala, entre com o celular, responda a uma questão e confira o placar. Reabra a mesma sala após um novo deploy e confira se o voto continua lá. Para mostrar os arquivos do banco, use **Docker → Volumes → spincraft-dokploy-dados** (o nome e a posição do explorador podem variar por versão).

## Começar com um banco novo

No primeiro deploy, a aplicação cria o arquivo e aplica os scripts em `migrations/`. O volume persiste quando o contêiner é substituído. Para preservar o banco, mantenha o nome do volume e deixe desmarcada qualquer opção de remover volumes. Guarde backups em outro local. Um repositório do código não é backup das respostas.

## Migrar os dados da instalação anterior

O registro da instalação anterior indica `/opt/spincraft/data/spincraft.sqlite`. Após o alerta de malware, faça a recuperação em ambiente isolado e use no novo servidor uma cópia confiável dos dados e novas credenciais. Preserve o disco e os backups originais. A recuperação desta aplicação não exige restaurar a VPS inteira.

1. Obtenha um backup SQLite consistente. Se o banco de origem estiver em uso, use a operação de backup do SQLite. Exemplo em uma cópia de recuperação, com a ferramenta sqlite3 instalada e um caminho de destino novo:

   ~~~sh
   sqlite3 /opt/spincraft/data/spincraft.sqlite ".backup '/caminho/seguro/spincraft-backup.sqlite'"
   sqlite3 /caminho/seguro/spincraft-backup.sqlite 'PRAGMA integrity_check;'
   ~~~

   Espere a resposta `ok`. Ao recuperar arquivos de um disco parado, leve o diretório de dados completo para a área isolada, incluindo o arquivo WAL, se existir, e gere a cópia consistente a partir dali. Copiar só o arquivo principal de um banco ativo pode deixar votos recentes para trás. A checagem de integridade verifica a estrutura do banco; a procedência da cópia também importa.

2. No servidor de destino limpo, escolha um **volume novo e vazio**. O exemplo abaixo usa `spincraft-restaurado-01`. Se esse nome já existir, escolha outro. Copie seu backup consistente para um diretório privado e indique seu caminho absoluto no comando. Execute no servidor que receberá o serviço.

   ~~~sh
   docker volume create spincraft-restaurado-01
   docker run --rm --mount type=volume,src=spincraft-restaurado-01,dst=/destino --mount type=bind,src=/caminho/seguro/spincraft-backup.sqlite,dst=/backup.sqlite,readonly node:24-bookworm-slim sh -ec 'test -f /backup.sqlite && test -z "$(ls -A /destino)" && cp /backup.sqlite /destino/spincraft.sqlite && chown node:node /destino /destino/spincraft.sqlite'
   ~~~

3. Antes de iniciar a aplicação com os dados recuperados, defina `SPINCRAFT_VOLUME=spincraft-restaurado-01` em **Environment** e faça o deploy. Ao abrir esse banco, a aplicação aplica apenas as migrações pendentes. Compare a quantidade de registros com a cópia de origem e teste uma sala ainda válida. Salas expiradas seguem a regra normal de expiração do aplicativo.
4. Depois de validar o endereço de teste, programe a troca de `sprincraft.online`. Se ainda houver uma rota manual do Spincraft no proxy, coordene a substituição para evitar duas rotas para o mesmo domínio. Restrinja qualquer mudança ao domínio do Spincraft.

## Referência do painel

- [Docker Compose no Dokploy](https://docs.dokploy.com/docs/core/docker-compose)
- [Domínios do Docker Compose](https://docs.dokploy.com/docs/core/docker-compose/domains)
