const redactionPatterns = [
  {
    regex:
      /\b(?:https?|ftp):\/\/[^\s/@]+@[\w.-]+(?::\d+)?(?:\/[^\s?#]*)?(?:\?[^\s#]*)?(?:#[^\s]*)?/gi,
  },
  { regex: /\bsk[-_][A-Za-z0-9_-]{6,}\b/g },
  { regex: /\bAIza[A-Za-z0-9_-]{8,}\b/g },
  { regex: /\bghp_[A-Za-z0-9]{20,}\b/g },
  { regex: /\bBearer\s+[A-Za-z0-9._~+/-]{8,}={0,2}(?![\w])/gi },
  {
    regex:
      /\b((?:api[_ -]?key|key|token|secret)\s*[:=]\s*["']?)([A-Za-z0-9+/_-]{16,}={0,2})/gi,
    captureIndex: 2,
  },
  { regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { regex: /(?<![\w])\+?\(?\d(?:[ ().-]*\d){9,}\)?(?![\w])/g },
]

export function redactSensitiveText(text) {
  if (typeof text !== 'string') {
    throw new TypeError('text must be a string')
  }

  const matches = []
  for (const { regex, captureIndex = 0 } of redactionPatterns) {
    for (const match of text.matchAll(regex)) {
      const value = match[captureIndex]
      const relativeStart = captureIndex === 0 ? 0 : match[0].indexOf(value)
      matches.push({
        start: match.index + relativeStart,
        end: match.index + relativeStart + value.length,
        value,
      })
    }
  }

  matches.sort((left, right) => left.start - right.start || right.end - left.end)

  const redactionMap = {}
  const placeholdersByValue = new Map()
  let redactedText = ''
  let cursor = 0

  for (const match of matches) {
    if (match.start < cursor) {
      continue
    }

    redactedText += text.slice(cursor, match.start)
    let placeholder = placeholdersByValue.get(match.value)
    if (!placeholder) {
      placeholder = `[REDACTED_${placeholdersByValue.size + 1}]`
      placeholdersByValue.set(match.value, placeholder)
      redactionMap[placeholder] = match.value
    }
    redactedText += placeholder
    cursor = match.end
  }

  redactedText += text.slice(cursor)

  return {
    redactedText,
    redactionMap,
    count: placeholdersByValue.size,
  }
}

export function unmaskPayload(data, redactionMap) {
  const mapping =
    redactionMap && typeof redactionMap === 'object' ? redactionMap : {}
  const placeholders = Object.keys(mapping)
  const matcher =
    placeholders.length > 0
      ? new RegExp(
          placeholders
            .map((placeholder) =>
              placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
            )
            .join('|'),
          'g',
        )
      : null

  function restore(value) {
    if (typeof value === 'string') {
      return matcher
        ? value.replace(matcher, (placeholder) => mapping[placeholder])
        : value
    }
    if (Array.isArray(value)) {
      return value.map(restore)
    }
    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, nestedValue]) => [
          restore(key),
          restore(nestedValue),
        ]),
      )
    }
    return value
  }

  return restore(data)
}
