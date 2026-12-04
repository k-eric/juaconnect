const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

type RequestOptions = RequestInit & {
  token?: string
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, headers, ...requestOptions } = options

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...requestOptions,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)

    const message =
      errorData?.message ||
      `Request failed with status ${response.status}`

    throw new Error(
      Array.isArray(message) ? message.join(', ') : message,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
