#!/usr/bin/env bash
# Alternativa sem plugin: pega um token e abre o OpenCode com ele.
# Limitação: o token NÃO é renovado. Quando expirar, feche e rode de novo.
# Precisa de curl e jq. Usa as mesmas variáveis do plugin.
set -euo pipefail

: "${LLMPROXY_AUTH_URL:?defina LLMPROXY_AUTH_URL}"
: "${LLMPROXY_USER:?defina LLMPROXY_USER}"
: "${LLMPROXY_PASS:?defina LLMPROXY_PASS}"
TOKEN_FIELD="${LLMPROXY_TOKEN_FIELD:-access_token}"

body="$(jq -n --arg u "$LLMPROXY_USER" --arg p "$LLMPROXY_PASS" '{username:$u, password:$p}')"
token="$(curl -fsS -X POST "$LLMPROXY_AUTH_URL" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<<"$body" | jq -er --arg f "$TOKEN_FIELD" '.[$f]')"

# O provider pode ler a chave da variável abaixo: troque "apiKey" no opencode.jsonc
# por "{env:LLMPROXY_API_KEY}" se for usar este script em vez do plugin.
LLMPROXY_API_KEY="$token" exec opencode "$@"
