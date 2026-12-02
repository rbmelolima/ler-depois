import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const FIREBASE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
const MAX_BYTES = 5 * 1024 * 1024
const MAX_REQUEST_BYTES = 8192
const MAX_REDIRECTS = 3
const REQUEST_TIMEOUT_MS = 10_000

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const allowedOrigins = (env.ALLOWED_ORIGINS || '').split(',').map((value) => value.trim()).filter(Boolean)
    const corsHeaders = origin && allowedOrigins.includes(origin) ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    } : { Vary: 'Origin' }

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
    if (origin && !allowedOrigins.includes(origin)) return json({ error: 'Origem não autorizada.' }, 403, corsHeaders)
    if (request.method !== 'POST') return json({ error: 'Método não permitido.' }, 405, corsHeaders)

    const path = new URL(request.url).pathname.replace(/\/$/, '')
    if (!['/extract', '/metadata'].includes(path)) return json({ error: 'Rota não encontrada.' }, 404, corsHeaders)
    if (!env.FIREBASE_PROJECT_ID || !env.ALLOWED_USER_UID || env.ALLOWED_USER_UID === 'configure-o-uid-do-proprietario') return json({ error: 'Worker sem Firebase project ou usuário proprietário configurado.' }, 500, corsHeaders)
    if (Number(request.headers.get('Content-Length')) > MAX_REQUEST_BYTES) return json({ error: 'A solicitação é grande demais.' }, 413, corsHeaders)

    try {
      await verifyFirebaseToken(request.headers.get('Authorization'), env.FIREBASE_PROJECT_ID, env.ALLOWED_USER_UID)
      const body = await readRequestJson(request)
      if (typeof body.url !== 'string' || body.url.length > 4096) return json({ error: 'Informe uma URL válida.' }, 400, corsHeaders)
      const { html, finalUrl } = await fetchHtml(body.url)
      const { document } = parseHTML(html, { location: { href: finalUrl.href } })
      document.querySelector('base')?.remove()

      if (path === '/metadata') {
        const title = document.querySelector('meta[property="og:title"]')?.getAttribute('content')
          || document.querySelector('meta[name="twitter:title"]')?.getAttribute('content')
          || document.querySelector('title')?.textContent
          || ''
        return json({ title: title.trim().slice(0, 500), domain: finalUrl.hostname.replace(/^www\./, '') }, 200, corsHeaders)
      }

      const article = new Readability(document, { charThreshold: 80 }).parse()
      if (!article?.content?.trim()) return json({ error: 'Não foi possível encontrar o conteúdo principal deste artigo.' }, 422, corsHeaders)
      return json({
        title: article.title || '',
        byline: article.byline || '',
        siteName: article.siteName || '',
        excerpt: article.excerpt || '',
        contentHtml: article.content,
        publishedTime: article.publishedTime || '',
      }, 200, corsHeaders)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (message === 'AUTH_REQUIRED') return json({ error: 'Sua sessão expirou. Entre novamente.' }, 401, corsHeaders)
      if (message.startsWith('INVALID_URL:')) return json({ error: message.slice('INVALID_URL:'.length) }, 400, corsHeaders)
      if (message === 'PAGE_TOO_LARGE') return json({ error: 'A página excede o limite de 5 MB.' }, 413, corsHeaders)
      if (message === 'REQUEST_TOO_LARGE') return json({ error: 'A solicitação é grande demais.' }, 413, corsHeaders)
      if (message === 'INVALID_JSON') return json({ error: 'O corpo da solicitação deve ser um JSON válido.' }, 400, corsHeaders)
      if (message === 'PAGE_TIMEOUT') return json({ error: 'A página demorou demais para responder.' }, 504, corsHeaders)
      if (message === 'REDIRECT_BLOCKED') return json({ error: 'A página redirecionou para um endereço que não pode ser acessado.' }, 400, corsHeaders)
      if (message.startsWith('PAGE_HTTP:')) return json({ error: `A página respondeu com erro ${message.slice(10)}.` }, 502, corsHeaders)
      if (message.startsWith('PAGE_TYPE:')) return json({ error: 'O endereço não aponta para uma página HTML.' }, 415, corsHeaders)
      if (message === 'FETCH_FAILED') return json({ error: 'Não foi possível acessar a página original.' }, 502, corsHeaders)
      if (error?.code === 'ERR_JWT_EXPIRED' || error?.code === 'ERR_JWS_INVALID' || error?.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED' || error?.code === 'ERR_JWKS_NO_MATCHING_KEY') return json({ error: 'Sua sessão é inválida ou expirou. Entre novamente.' }, 401, corsHeaders)
      return json({ error: 'Não foi possível processar esta página.' }, 500, corsHeaders)
    }
  },
}

function json(body, status, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } })
}

async function readRequestJson(request) {
  if (!request.body) throw new Error('INVALID_JSON')
  const reader = request.body.getReader()
  const chunks = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel()
        throw new Error('REQUEST_TOO_LARGE')
      }
      chunks.push(value)
    }
  } catch (error) {
    if (error.message === 'REQUEST_TOO_LARGE') throw error
    throw new Error('INVALID_JSON', { cause: error })
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
  try { return JSON.parse(new TextDecoder().decode(bytes)) }
  catch (error) { throw new Error('INVALID_JSON', { cause: error }) }
}

async function verifyFirebaseToken(header, projectId, allowedUid) {
  const token = header?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) throw new Error('AUTH_REQUIRED')
  try {
    const { payload } = await jwtVerify(token, FIREBASE_KEYS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    })
    if (!payload.sub || payload.sub !== allowedUid) throw new Error('AUTH_REQUIRED')
  } catch {
    throw new Error('AUTH_REQUIRED')
  }
}

function safeUrl(input) {
  let url
  try { url = new URL(input) } catch { throw new Error('INVALID_URL:O endereço informado não é uma URL válida.') }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('INVALID_URL:Somente endereços http:// ou https:// são aceitos.')
  if (url.username || url.password) throw new Error('INVALID_URL:Endereços com usuário e senha não são permitidos.')
  const standardPort = url.protocol === 'http:' ? '80' : '443'
  if (url.port && url.port !== standardPort) throw new Error('INVALID_URL:Somente portas web padrão (80 e 443) são aceitas.')
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (isPrivateHost(host)) throw new Error('INVALID_URL:Endereços locais ou de rede privada não são permitidos.')
  url.hash = ''
  return url
}

function isPrivateHost(host) {
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal') || host === 'metadata.google.internal') return true
  if (host.includes(':')) {
    const address = host.toLowerCase()
    return address === '::' || address === '::1' || address.startsWith('::ffff:') || address.startsWith('fc') || address.startsWith('fd') || /^fe[89ab]/.test(address) || address.startsWith('ff') || address.startsWith('2001:db8:')
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const octets = host.split('.').map(Number)
    if (octets.some((part) => part < 0 || part > 255)) return true
    const [a, b, c] = octets
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127)
      || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && (b === 0 || b === 168)) || (a === 198 && (b === 18 || b === 19))
      || (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113)
  }
  return false
}

async function fetchHtml(input) {
  let url = safeUrl(input)
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  let response
  try {
    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect += 1) {
      response = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
        signal,
        headers: { Accept: 'text/html,application/xhtml+xml;q=0.9' },
      })
      if (![301, 302, 303, 307, 308].includes(response.status)) break
      const location = response.headers.get('Location')
      if (!location || redirect === MAX_REDIRECTS) throw new Error('REDIRECT_BLOCKED')
      await response.body?.cancel()
      url = safeUrl(new URL(location, url).href)
    }
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new Error('PAGE_TIMEOUT', { cause: error })
    if (error.message === 'REDIRECT_BLOCKED' || error.message.startsWith('INVALID_URL:')) throw error
    throw new Error('FETCH_FAILED', { cause: error })
  }
  if (!response?.ok) throw new Error(`PAGE_HTTP:${response?.status || 502}`)
  const contentType = response.headers.get('Content-Type') || ''
  if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) throw new Error(`PAGE_TYPE:${contentType}`)
  const declaredLength = Number(response.headers.get('Content-Length'))
  if (declaredLength && declaredLength > MAX_BYTES) throw new Error('PAGE_TOO_LARGE')
  return { html: await readLimited(response.body), finalUrl: url }
}

async function readLimited(stream) {
  if (!stream) throw new Error('FETCH_FAILED')
  const reader = stream.getReader()
  const chunks = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BYTES) {
        await reader.cancel()
        throw new Error('PAGE_TOO_LARGE')
      }
      chunks.push(value)
    }
  } catch (error) {
    if (error.message === 'PAGE_TOO_LARGE') throw error
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') throw new Error('PAGE_TIMEOUT', { cause: error })
    throw new Error('FETCH_FAILED', { cause: error })
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
}
