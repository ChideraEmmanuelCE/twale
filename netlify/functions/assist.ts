import assistApi from '../../api/assist'

type NetlifyEvent = {
  httpMethod: string
  headers?: Record<string, string | undefined>
  body?: string | null
  isBase64Encoded?: boolean
}

export async function handler(event: NetlifyEvent) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'content-type': 'application/json; charset=utf-8', allow: 'POST' },
      body: JSON.stringify({ error: 'Method not allowed.' }),
    }
  }

  let body: Record<string, unknown>
  try {
    const raw = event.body
      ? event.isBase64Encoded
        ? Buffer.from(event.body, 'base64').toString('utf8')
        : event.body
      : '{}'
    body = JSON.parse(raw)
  } catch {
    return {
      statusCode: 400,
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ error: 'The request body must be valid JSON.' }),
    }
  }

  let statusCode = 200
  let responseBody = '{}'
  const response = {
    status(code: number) {
      statusCode = code
      return this
    },
    setHeader() {
      return this
    },
    send(value: string) {
      responseBody = value
      return this
    },
  }

  try {
    await assistApi(
      { method: event.httpMethod, headers: event.headers || {}, body },
      response,
    )
  } catch {
    statusCode = 500
    responseBody = JSON.stringify({ error: 'Twale Assist is temporarily unavailable. Please try again.' })
  }

  return {
    statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
    body: responseBody,
  }
}
