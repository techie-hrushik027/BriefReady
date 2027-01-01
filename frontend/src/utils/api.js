const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

export async function analyzeBrief({ rawText, sentBy, readBy }) {
  const response = await fetch(`${API_URL}/api/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      raw_text: rawText,
      sent_by: sentBy,
      read_by: readBy,
    }),
  })

  if (!response.ok) {
    let errorBody
    try {
      errorBody = await response.json()
    } catch {
      errorBody = null
    }

    const detail = errorBody?.detail
    const message =
      typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((item) => item?.msg).filter(Boolean).join('; ')
          : ''

    throw new Error(message || `Request failed (${response.status}).`)
  }

  return response.json()
}
