import assistApi from '../../api/assist.ts'

export default async (request: Request) => {
  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method not allowed.' },
      { status: 405, headers: { allow: 'POST' } },
    )
  }

  let body: Record<string, unknown>
  try {
    body = await request.json() as Record<string, unknown>
  } catch {
    return Response.json(
      { error: 'The request body must be valid JSON.' },
      { status: 400 },
    )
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
      {
        method: request.method,
        headers: Object.fromEntries(request.headers.entries()),
        body,
      },
      response,
    )
  } catch {
    statusCode = 500
    responseBody = JSON.stringify({
      error: 'Twale Assist is temporarily unavailable. Please try again.',
    })
  }

  return new Response(responseBody, {
    status: statusCode,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

export const config = {
  path: '/api/assist',
  method: 'POST',
}
