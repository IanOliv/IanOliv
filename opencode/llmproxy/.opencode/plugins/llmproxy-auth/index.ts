// Plugin do OpenCode (V2) que autentica no LLM proxy.
// Faz POST no endpoint de auth com usuário e senha, guarda o token em memória
// até 1 minuto antes de expirar e injeta "Authorization: Bearer <token>"
// só nas chamadas do provider "llmproxy".
//
// Variáveis de ambiente (nenhum valor fica no repo):
//   LLMPROXY_AUTH_URL       URL do endpoint de auth (obrigatória)
//   LLMPROXY_USER           usuário (obrigatória)
//   LLMPROXY_PASS           senha (obrigatória)
//   LLMPROXY_TOKEN_FIELD    campo do token na resposta (padrão: access_token)
//   LLMPROXY_EXPIRES_FIELD  campo da validade em segundos (padrão: expires_in)
//   LLMPROXY_AUTH_FORMAT    "json" (padrão) ou "form" para application/x-www-form-urlencoded
import { Plugin } from "@opencode/plugin"

const PROVIDER_ID = "llmproxy"
const SAFETY_MARGIN_MS = 60_000 // renova 1 min antes de expirar
const DEFAULT_TTL_S = 300 // se a resposta não trouxer validade

let cached: { token: string; expiresAt: number } | undefined
let inflight: Promise<string> | undefined

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`[llmproxy-auth] variável ${name} não definida`)
  return value
}

async function fetchToken(): Promise<string> {
  const url = requireEnv("LLMPROXY_AUTH_URL")
  const username = requireEnv("LLMPROXY_USER")
  const password = requireEnv("LLMPROXY_PASS")
  const tokenField = process.env.LLMPROXY_TOKEN_FIELD ?? "access_token"
  const expiresField = process.env.LLMPROXY_EXPIRES_FIELD ?? "expires_in"
  const asForm = process.env.LLMPROXY_AUTH_FORMAT === "form"

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": asForm ? "application/x-www-form-urlencoded" : "application/json" },
    body: asForm
      ? new URLSearchParams({ username, password }).toString()
      : JSON.stringify({ username, password }),
  })
  if (!res.ok) throw new Error(`[llmproxy-auth] auth falhou: HTTP ${res.status}`)

  const data = (await res.json()) as Record<string, unknown>
  const token = data[tokenField]
  if (typeof token !== "string" || !token) {
    throw new Error(`[llmproxy-auth] campo "${tokenField}" não veio na resposta de auth`)
  }
  const ttl = Number(data[expiresField]) || DEFAULT_TTL_S
  cached = { token, expiresAt: Date.now() + ttl * 1000 - SAFETY_MARGIN_MS }
  return token
}

async function getToken(): Promise<string> {
  if (cached && Date.now() < cached.expiresAt) return cached.token
  // Evita várias chamadas de auth ao mesmo tempo.
  inflight ??= fetchToken().finally(() => (inflight = undefined))
  return inflight
}

export default Plugin.define({
  id: "llmproxy-auth",
  async setup(ctx) {
    await ctx.session.hook(
      "model.request",
      async (event) => {
        event.headers["Authorization"] = `Bearer ${await getToken()}`
      },
      { providerID: PROVIDER_ID },
    )
  },
})
