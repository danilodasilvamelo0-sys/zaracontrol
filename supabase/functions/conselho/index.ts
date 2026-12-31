// Notificação diária do site. POST com a inscrição do navegador: cadastra e envia um toque de teste.
// POST vazio (pg_cron): depois das 21h de Brasília, envia a quem ainda não recebeu hoje. Chamar de novo não repete.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const SITE = 'https://danilodasilvamelo0-sys.github.io'
const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'content-type' }
const HORA = 21, MAXIMO = 20
// Só servidores de notificação dos navegadores: a função não pode ser usada para chamar outros endereços
const PERMITIDOS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const tabela = () => db.from('push_inscricoes')
const responder = (dados: unknown, status = 200) => Response.json(dados, { status, headers: cors })

async function tocar(endpoint: string, hoje: string) {
  const { headers } = webpush.generateRequestDetails({ endpoint, keys: { p256dh: '', auth: '' } }, null, {
    TTL: 6 * 3600,
    vapidDetails: { subject: SITE, publicKey: Deno.env.get('VAPID_PUBLICA')!, privateKey: Deno.env.get('VAPID_PRIVADA')! },
  })
  delete headers['Content-Length']
  const r = await fetch(endpoint, { method: 'POST', headers, signal: AbortSignal.timeout(15000) })
  if (r.ok) await tabela().update({ enviado_em: hoje }).eq('endpoint', endpoint)
  else if (r.status === 404 || r.status === 410) await tabela().delete().eq('endpoint', endpoint) // desligada no aparelho
  else console.error('Notificação recusada:', r.status, await r.text())
  return r.status
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return responder({ erro: 'Use POST' }, 405)
  try {
    const brasil = new Date(Date.now() - 3 * 3600000).toISOString() // Brasília, sem horário de verão
    const hoje = brasil.slice(0, 10), hora = Number(brasil.slice(11, 13))

    let corpo
    try { corpo = JSON.parse(await req.text() || '{}') } catch { return responder({ erro: 'Dados inválidos' }, 400) }
    const endpoint = corpo?.endpoint
    if (endpoint !== undefined) {
      if (typeof endpoint !== 'string' || endpoint.length > 1000 || !PERMITIDOS.test(endpoint)) return responder({ erro: 'Inscrição inválida' }, 400)
      const { count, error: erroConta } = await tabela().select('endpoint', { count: 'exact', head: true }).neq('endpoint', endpoint)
      if (erroConta) throw erroConta
      if ((count ?? 0) >= MAXIMO) return responder({ erro: 'Limite de aparelhos' }, 429)
      const { error } = await tabela().upsert({ endpoint })
      if (error) throw error
      const status = await tocar(endpoint, hoje)
      // O teste não conta como o envio das 21h
      if (hora < HORA) await tabela().update({ enviado_em: null }).eq('endpoint', endpoint)
      return responder({ status }, status < 300 ? 200 : 502)
    }

    if (hora < HORA) return responder({ enviadas: 0 })
    const { data, error } = await tabela().select('endpoint').or(`enviado_em.is.null,enviado_em.lt.${hoje}`)
    if (error) throw error
    const status = await Promise.all(data.map((x) => tocar(x.endpoint, hoje).catch((e) => { console.error(e); return 0 })))
    return responder({ enviadas: status.filter((s) => s >= 200 && s < 300).length })
  } catch (e) {
    console.error(e)
    return responder({ erro: 'Falha no servidor' }, 500)
  }
})
