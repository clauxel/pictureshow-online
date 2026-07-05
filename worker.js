const CONFIG = {
  brand: 'Picture Show',
  domain: 'pictureshow.online',
  canonicalOrigin: 'https://pictureshow.online',
  support: 'support@aigeamy.com',
  plans: {
    archivist: {
      id: 'archivist',
      name: 'Archivist Pass',
      amountUsd: 12,
      description: 'Original printable dossier template and export conveniences for Picture Show.',
    },
    screening: {
      id: 'screening',
      name: 'Screening Kit',
      amountUsd: 29,
      description: 'Original discussion prompts and watch-party facilitation templates.',
    },
  },
}

const ALT_HOSTS = new Set(['www.' + CONFIG.domain])
const PAYPAL_ENV_VALUES = new Set(['sandbox', 'live'])

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx)
  },
}

export async function handleRequest(request, env = {}, ctx = {}) {
  const url = new URL(request.url)

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: securityHeaders(request) })
  }

  if (url.pathname === '/api/runtime') {
    return jsonResponse(runtimePayload(env), 200, request)
  }

  if (url.pathname === '/api/checkout') {
    return handleCheckout(request, env, ctx)
  }

  if (url.pathname === '/api/analytics') {
    return handleAnalytics(request, env, ctx)
  }

  if (url.pathname === '/' || url.pathname === '/index.html') {
    return serveIndex(request, env)
  }

  return serveAssetOrNotFound(request, env)
}

function securityHeaders(request) {
  const headers = new Headers({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cache-Control': 'no-store',
  })
  const origin = request?.headers?.get?.('Origin')
  if (originAllowed(origin)) {
    headers.set('Access-Control-Allow-Origin', origin)
    headers.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept')
    headers.set('Vary', 'Origin')
  }
  return headers
}

function originAllowed(origin) {
  if (!origin) return false
  try {
    const url = new URL(origin)
    return url.hostname === CONFIG.domain ||
      ALT_HOSTS.has(url.hostname) ||
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.hostname.endsWith('.workers.dev') ||
      url.hostname.endsWith('.pages.dev')
  } catch {
    return false
  }
}

function withSecurity(response, request) {
  const headers = new Headers(response.headers)
  for (const [key, value] of securityHeaders(request)) headers.set(key, value)
  return new Response(response.body, { status: response.status, headers })
}

function jsonResponse(data, status = 200, request = null) {
  const headers = securityHeaders(request)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  return new Response(JSON.stringify(data), { status, headers })
}

async function serveIndex(request, env) {
  if (!env?.SITE_ASSETS?.fetch) {
    return textResponse('Picture Show Worker is running. Bind SITE_ASSETS to serve index.html.', 'text/plain; charset=utf-8', request)
  }
  const assetUrl = new URL(request.url)
  assetUrl.pathname = '/index.html'
  const response = await env.SITE_ASSETS.fetch(new Request(assetUrl, request))
  return withAssetHeaders(response, request, 'text/html; charset=utf-8')
}

async function serveAssetOrNotFound(request, env) {
  if (env?.SITE_ASSETS?.fetch) {
    const response = await env.SITE_ASSETS.fetch(request)
    if (response.status !== 404) return withAssetHeaders(response, request)
  }
  return jsonResponse({ ok: false, error: 'Not found.' }, 404, request)
}

function textResponse(body, contentType, request = null) {
  const headers = securityHeaders(request)
  headers.set('Content-Type', contentType)
  headers.set('Cache-Control', 'public, max-age=180')
  return new Response(body, { status: 200, headers })
}

function withAssetHeaders(response, request, forcedContentType = '') {
  const headers = new Headers(response.headers)
  for (const [key, value] of securityHeaders(request)) headers.set(key, value)
  headers.set('Cache-Control', 'public, max-age=300')
  if (forcedContentType) headers.set('Content-Type', forcedContentType)
  return new Response(response.body, { status: response.status, headers })
}

function runtimePayload(env) {
  return {
    ok: true,
    brand: CONFIG.brand,
    canonicalOrigin: CONFIG.canonicalOrigin,
    paymentProvider: 'paypal',
    paymentConfigured: paypalConfigured(env),
    turnstileConfigured: Boolean(env?.TURNSTILE_SECRET_KEY),
    endpoints: {
      runtime: '/api/runtime',
      checkout: '/api/checkout',
      analytics: '/api/analytics',
    },
    plans: Object.fromEntries(Object.values(CONFIG.plans).map((plan) => [plan.id, {
      id: plan.id,
      name: plan.name,
      amountUsd: plan.amountUsd,
      description: plan.description,
      noAutomaticRenewal: true,
    }])),
  }
}

function paypalConfigured(env) {
  return Boolean(env?.PAYPAL_CLIENT_ID && env?.PAYPAL_CLIENT_SECRET)
}

function normalizePlan(body = {}) {
  const planId = Object.prototype.hasOwnProperty.call(CONFIG.plans, body.plan) ? body.plan : 'archivist'
  return CONFIG.plans[planId]
}

async function readJson(request, maxBytes = 4000) {
  const contentType = request.headers.get('Content-Type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Response(JSON.stringify({ ok: false, error: 'Content-Type must be application/json.' }), {
      status: 415,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
  const text = await request.text()
  if (text.length > maxBytes) {
    throw new Response(JSON.stringify({ ok: false, error: 'Request body is too large.' }), {
      status: 413,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Response(JSON.stringify({ ok: false, error: 'Invalid JSON body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}

async function handleCheckout(request, env, ctx) {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, request)
  }

  let body
  try {
    body = await readJson(request)
  } catch (response) {
    return withSecurity(response, request)
  }

  const plan = normalizePlan(body)
  if (!paypalConfigured(env)) {
    await recordEvent(env, ctx, request, 'checkout_config_missing', { plan: plan.id, provider: 'paypal' })
    return jsonResponse({
      ok: false,
      provider: 'paypal',
      paymentConfigured: false,
      plan: plan.id,
      error: 'PayPal checkout is not configured. Set PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, and PAYPAL_ENV in the Worker environment.',
    }, 503, request)
  }

  const turnstile = await verifyTurnstile(body.turnstileToken, request, env)
  if (!turnstile.ok) {
    await recordEvent(env, ctx, request, 'checkout_turnstile_blocked', { plan: plan.id, configured: turnstile.configured })
    return jsonResponse({ ok: false, error: turnstile.error, turnstileConfigured: turnstile.configured }, turnstile.status, request)
  }

  const base = paypalBase(env)
  const accessToken = await createPayPalAccessToken(base, env)
  if (!accessToken) {
    await recordEvent(env, ctx, request, 'checkout_paypal_token_failed', { plan: plan.id })
    return jsonResponse({ ok: false, paymentConfigured: true, error: 'PayPal access token could not be created.' }, 502, request)
  }

  const order = await createPayPalOrder(base, accessToken, safeOrigin(request), plan)
  if (!order.ok) {
    await recordEvent(env, ctx, request, 'checkout_paypal_order_failed', { plan: plan.id, status: order.status })
    return jsonResponse({ ok: false, paymentConfigured: true, error: 'PayPal order could not be created.', providerStatus: order.status }, 502, request)
  }

  await recordEvent(env, ctx, request, 'checkout_started', { plan: plan.id, provider: 'paypal' })
  return jsonResponse({
    ok: true,
    provider: 'paypal',
    paymentConfigured: true,
    plan: plan.id,
    amountUsd: plan.amountUsd,
    orderId: order.data.id,
    approvalUrl: order.approvalUrl,
  }, 200, request)
}

async function verifyTurnstile(token, request, env) {
  if (!env?.TURNSTILE_SECRET_KEY) {
    return {
      ok: false,
      configured: false,
      status: 503,
      error: 'Turnstile is not configured. Set TURNSTILE_SECRET_KEY before enabling paid checkout.',
    }
  }
  if (!token || typeof token !== 'string' || token.length > 4096) {
    return { ok: false, configured: true, status: 403, error: 'Turnstile token is missing.' }
  }

  const form = new FormData()
  form.append('secret', env.TURNSTILE_SECRET_KEY)
  form.append('response', token)
  const ip = request.headers.get('CF-Connecting-IP')
  if (ip) form.append('remoteip', ip)

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.success !== true) {
    return { ok: false, configured: true, status: 403, error: 'Turnstile verification failed.' }
  }
  return { ok: true, configured: true }
}

function paypalBase(env) {
  const mode = String(env?.PAYPAL_ENV || 'sandbox').toLowerCase()
  const normalized = PAYPAL_ENV_VALUES.has(mode) ? mode : 'sandbox'
  return normalized === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'
}

async function createPayPalAccessToken(base, env) {
  const credentials = btoa(env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_CLIENT_SECRET)
  const response = await fetch(base + '/v1/oauth2/token', {
    method: 'POST',
    headers: {
      'Authorization': 'Basic ' + credentials,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  if (!response.ok) return ''
  const data = await response.json().catch(() => ({}))
  return typeof data.access_token === 'string' ? data.access_token : ''
}

async function createPayPalOrder(base, accessToken, origin, plan) {
  const response = await fetch(base + '/v2/checkout/orders', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: 'pictureshow-' + plan.id,
        description: plan.description,
        amount: {
          currency_code: 'USD',
          value: plan.amountUsd.toFixed(2),
        },
      }],
      application_context: {
        brand_name: CONFIG.brand,
        landing_page: 'BILLING',
        user_action: 'PAY_NOW',
        return_url: origin + '/?checkout=success&plan=' + encodeURIComponent(plan.id),
        cancel_url: origin + '/?checkout=cancelled&plan=' + encodeURIComponent(plan.id),
      },
    }),
  })
  const data = await response.json().catch(() => ({}))
  const approvalUrl = Array.isArray(data.links)
    ? data.links.find((link) => link.rel === 'approve')?.href || ''
    : ''
  return { ok: response.ok && Boolean(approvalUrl), status: response.status, data, approvalUrl }
}

function safeOrigin(request) {
  const url = new URL(request.url)
  if (url.hostname === CONFIG.domain || ALT_HOSTS.has(url.hostname)) return CONFIG.canonicalOrigin
  return url.origin
}

async function handleAnalytics(request, env, ctx) {
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, request)
  }
  let body
  try {
    body = await readJson(request, 3000)
  } catch (response) {
    return withSecurity(response, request)
  }
  await recordEvent(env, ctx, request, String(body.event || 'unknown').slice(0, 80), {
    section: String(body.section || '').slice(0, 80),
  })
  return jsonResponse({ ok: true, stored: Boolean(env?.ANALYTICS_DB) }, 200, request)
}

async function recordEvent(env, ctx, request, event, payload = {}) {
  if (!env?.ANALYTICS_DB?.prepare) return
  const url = new URL(request.url)
  const safePayload = JSON.stringify({
    ...payload,
    path: url.pathname,
    at: new Date().toISOString(),
  }).slice(0, 2000)
  const promise = env.ANALYTICS_DB.prepare(
    'CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);'
  ).run().then(() => env.ANALYTICS_DB.prepare(
    'INSERT INTO events (event, payload, created_at) VALUES (?, ?, ?);'
  ).bind(event.slice(0, 120), safePayload, new Date().toISOString()).run()).catch(() => {})
  if (ctx?.waitUntil) ctx.waitUntil(promise)
  else await promise
}
