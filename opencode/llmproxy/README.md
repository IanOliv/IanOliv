# OpenCode + LLM proxy

Configuração do [OpenCode](https://opencode.ai) para usar um LLM proxy compatível com a API da OpenAI, com login por usuário e senha.

Nenhum segredo fica aqui: URLs, usuário e senha vêm de variáveis de ambiente.

## O que tem

| Arquivo | Para que serve |
|---|---|
| `opencode.jsonc` | Provider `llmproxy` (formato V2 do OpenCode), apontando para o proxy |
| `.opencode/plugins/llmproxy-auth/index.ts` | Plugin que pega o token, guarda até 1 min antes de expirar e manda `Authorization: Bearer` só para o `llmproxy` |
| `scripts/opencode-llmproxy.sh` | Alternativa sem plugin: pega o token com `curl` + `jq` e abre o OpenCode (não renova o token) |
| `.env.example` | Variáveis que você precisa preencher |

## Variáveis de ambiente

| Variável | Obrigatória | Exemplo |
|---|---|---|
| `LLMPROXY_BASE_URL` | sim | `http://localhost:4000/v1` (precisa terminar em `/v1`) |
| `LLMPROXY_AUTH_URL` | sim | `http://localhost:4000/auth/token` |
| `LLMPROXY_USER` | sim | seu usuário |
| `LLMPROXY_PASS` | sim | sua senha |
| `LLMPROXY_TOKEN_FIELD` | não | `access_token` (padrão) |
| `LLMPROXY_EXPIRES_FIELD` | não | `expires_in` (padrão, em segundos) |
| `LLMPROXY_AUTH_FORMAT` | não | `json` (padrão) ou `form` |

## Como usar

1. Copie `opencode.jsonc` e a pasta `.opencode/` para a raiz do seu projeto (ou para `~/.config/opencode/` para valer em todos).
2. Troque os modelos de exemplo em `opencode.jsonc` pelos que o proxy expõe.
3. Exporte as variáveis (veja `.env.example`) e rode `opencode`.
4. Escolha o modelo `llmproxy/<modelo>`.

Sem plugin: troque `"apiKey": "placeholder"` por `"apiKey": "{env:LLMPROXY_API_KEY}"` e rode `scripts/opencode-llmproxy.sh`.

## Pontos a conferir

- **Resposta do endpoint de auth:** o plugin espera JSON com `access_token` e `expires_in`. Se o seu proxy usar outros nomes, ajuste `LLMPROXY_TOKEN_FIELD` e `LLMPROXY_EXPIRES_FIELD`. Se o login não for `{"username","password"}` em JSON, ajuste `fetchToken()`.
- **Hook `model.request`:** escrito pela doc atual (V2) de plugins. Se o header não chegar no proxy, confira a doc em <https://opencode.ai/docs/build/plugins/server>.
- **OpenCode V1:** o V1 usava `provider` / `npm` / `options` no config e o hook `chat.headers` no plugin. Estes arquivos são para o V2.
- **Imagens:** podem não passar pelo provider compatível com OpenAI, depende do proxy e do modelo.
- **OAuth2 padrão:** se o proxy usar OAuth2 de verdade (client credentials etc.), um plugin pronto como o `opencode-oauth2` pode substituir este.
