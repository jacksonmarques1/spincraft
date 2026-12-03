# Publicação no Dokploy

## Configurar o serviço

1. Em **Projects → spincraft → production**, abra o recurso **Compose**. Se precisar criá-lo, use **Create Service → Compose** e nomeie o recurso como `site`.
2. Em **General**, selecione o repositório `jacksonmarques1/spincraft`, a branch `main` e o caminho `./compose.yaml`. Escolha **Docker Compose** se o painel pedir um tipo de execução.
3. Em **Environment**, adicione `GEMINI_API_KEY` para habilitar a geração pelo Gemini. Consulte [`.env.example`](../.env.example) para as opções de integração e armazenamento. Mantenha as credenciais nos campos de ambiente do Dokploy.
4. Em **Domains**, configure um endereço de teste com HTTPS, serviço `spincraft` e porta interna `3000`. Aponte o endereço para o servidor que executará a aplicação.
5. Faça o deploy e confira **Deployments** e **Logs**. Abra uma sala pelo endereço de teste, participe pelo celular e envie uma resposta. Faça um novo deploy e confirme que a resposta permanece na mesma sala.

O [Dockerfile](../Dockerfile) instala as dependências com o arquivo de versões fixadas e compila o site. O [Compose](../compose.yaml) inicia a aplicação e monta o volume do SQLite. Use uma instância da aplicação por arquivo de banco.

## Persistência e backup

O volume padrão é `spincraft-dokploy-dados`. O SQLite fica em `/app/data/spincraft.sqlite` no contêiner. Consulte o volume em **Docker → Volumes** pelo nome escolhido. Para ambientes separados, configure um valor distinto de `SPINCRAFT_VOLUME` para cada ambiente.

O volume persiste entre deploys se for mantido com o mesmo nome. Preserve o volume ao substituir o serviço e guarde backups do banco em armazenamento separado. Para um banco novo, a aplicação cria o arquivo e aplica as migrações de [`migrations/`](../migrations/).

## Restaurar um banco existente

Em uma área de recuperação confiável, gere uma cópia consistente com a ferramenta `sqlite3`. Substitua os caminhos pelos arquivos de origem e destino. O comando de verificação deve retornar `ok`.

```sh
sqlite3 /caminho/da/origem/spincraft.sqlite ".backup '/caminho/seguro/spincraft-backup.sqlite'"
sqlite3 /caminho/seguro/spincraft-backup.sqlite 'PRAGMA integrity_check;'
```

Ao recuperar o banco de um disco parado, preserve também o WAL, se existir, até gerar uma cópia consistente. A verificação de integridade examina a estrutura do banco. Use uma origem confiável e proteja o backup, pois ele contém dados das salas.

No servidor de destino, crie um volume vazio com um nome exclusivo. Copie o backup para o caminho privado indicado no comando. A verificação de volume vazio evita sobrescrever um banco existente.

```sh
docker volume create spincraft-restaurado-01
docker run --rm \
  --mount type=volume,src=spincraft-restaurado-01,dst=/destino \
  --mount type=bind,src=/caminho/seguro/spincraft-backup.sqlite,dst=/backup.sqlite,readonly \
  node:24-bookworm-slim sh -ec 'test -f /backup.sqlite && test -z "$(ls -A /destino)" && cp /backup.sqlite /destino/spincraft.sqlite && chown node:node /destino /destino/spincraft.sqlite'
```

Defina `SPINCRAFT_VOLUME=spincraft-restaurado-01` em **Environment** e faça o deploy. O aplicativo aplica as migrações pendentes. Valide os registros com um endereço de teste antes de trocar o domínio principal. Se o domínio já tiver uma rota manual no proxy, coordene a troca para evitar duas rotas para o mesmo endereço.

## Referências

- [Docker Compose no Dokploy](https://docs.dokploy.com/docs/core/docker-compose)
- [Domínios do Docker Compose](https://docs.dokploy.com/docs/core/docker-compose/domains)
