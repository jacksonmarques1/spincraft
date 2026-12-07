# Spincraft na Cloudflare

O Worker serve o Next.js e encaminha as operações de sala para um Durable Object por PIN. Cada sala usa SQLite persistente dentro do objeto. O navegador recebe avisos de mudança por WebSocket. O prazo da rodada é processado por um alarme do Durable Object.

O primeiro deploy cria um ambiente vazio. O código e as migrações vêm do repositório. As salas e respostas da instalação anterior ficam fora dessa instalação.

## Compilar e testar

Use Node.js 24 e pnpm 11.15.1.

```sh
pnpm install --frozen-lockfile
pnpm cf:build
pnpm cf:preview --port 8794
```

Em outra sessão, execute `node tests/cloudflare-smoke.mjs`. O teste cria uma sala, entra como participante, confirma um voto, aguarda o gabarito automático e verifica o relatório. O teste usa `http://127.0.0.1:8794` por padrão.

No Windows, se o OpenNext falhar ao copiar links simbólicos, use um ambiente Linux ou uma instalação do pnpm com `node-linker=hoisted`.

## Publicar

Use uma conta no plano **Workers Free**. Faça login com `pnpm exec wrangler login` e publique com `pnpm cf:deploy`. O arquivo [`wrangler.jsonc`](../wrangler.jsonc) provisiona a classe SQLite e mantém o endereço `workers.dev` habilitado.

Se precisar de geração com Gemini, cadastre `GEMINI_API_KEY` com `pnpm exec wrangler secret put GEMINI_API_KEY`. Para testar opções localmente, use `.dev.vars` no computador.

Valide a entrada por PIN, os votos, o prazo da rodada, o ranking e o relatório em duas sessões antes de ligar o domínio. Para preservar uma instalação, mantenha o mesmo Worker e as migrações já aplicadas.

- [Limites do Workers Free](https://developers.cloudflare.com/workers/platform/limits/)
- [Cotas dos Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- [Domínio personalizado no Worker](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
