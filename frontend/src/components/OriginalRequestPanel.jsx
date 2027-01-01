function findQuoteRanges(text, confirmed, unclear) {
  if (typeof text !== 'string') {
    return null
  }

  const quotes = [
    ...(Array.isArray(confirmed)
      ? confirmed.map((item) => ({ quote: item?.exact_quote, tone: 'confirmed' }))
      : []),
    ...(Array.isArray(unclear)
      ? unclear.map((item) => ({ quote: item?.exact_quote, tone: 'unclear' }))
      : []),
  ]
  const ranges = new Map()

  for (const { quote, tone } of quotes) {
    if (typeof quote !== 'string' || !quote.trim()) {
      return null
    }

    let found = false
    let fromIndex = 0
    while (fromIndex < text.length) {
      const start = text.indexOf(quote, fromIndex)
      if (start === -1) {
        break
      }

      found = true
      const end = start + quote.length
      ranges.set(`${start}:${end}:${tone}`, { start, end, tone })
      fromIndex = end
    }

    if (!found) {
      return null
    }
  }

  const orderedRanges = [...ranges.values()].sort(
    (left, right) => left.start - right.start || right.end - left.end,
  )
  let endOfPrevious = 0
  for (const range of orderedRanges) {
    if (range.start < endOfPrevious) {
      return null
    }
    endOfPrevious = range.end
  }

  return orderedRanges
}

function renderTextWithRedactionTags(text, keyPrefix) {
  return text.split(/(\[REDACTED_\d+\])/g).map((part, index) => {
    if (/^\[REDACTED_\d+\]$/.test(part)) {
      return (
        <code key={`${keyPrefix}-${index}`} className="redaction-tag">
          {part}
        </code>
      )
    }

    return part
  })
}

function OriginalRequestPanel({
  redactedText,
  confirmed,
  unclear,
  redactionCount = 0,
  downgradedCount = 0,
}) {
  const safeText = typeof redactedText === 'string' ? redactedText : ''
  const ranges = findQuoteRanges(safeText, confirmed, unclear)
  let content

  if (!safeText) {
    content = 'Submit a request to preview the redacted text sent for analysis.'
  } else if (!ranges || ranges.length === 0) {
    content = renderTextWithRedactionTags(safeText, 'plain')
  } else {
    const parts = []
    let cursor = 0
    for (const range of ranges) {
      if (range.start > cursor) {
        parts.push(
          ...renderTextWithRedactionTags(
            safeText.slice(cursor, range.start),
            `before-${range.start}`,
          ),
        )
      }
      parts.push(
        <mark
          key={`${range.start}:${range.end}:${range.tone}`}
          className={`rounded-sm ${
            range.tone === 'confirmed' ? 'quote-confirmed' : 'quote-unclear'
          }`}
        >
          {renderTextWithRedactionTags(
            safeText.slice(range.start, range.end),
            `quote-${range.start}`,
          )}
        </mark>,
      )
      cursor = range.end
    }
    if (cursor < safeText.length) {
      parts.push(
        ...renderTextWithRedactionTags(
          safeText.slice(cursor),
          `after-${cursor}`,
        ),
      )
    }
    content = parts
  }

  return (
    <section className="rounded-md border border-divider bg-canvas p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-sand">Original request</h2>
          <p className="mt-1 text-xs text-sand-muted">
            Redacted text submitted for analysis
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-sm border border-sand-border bg-surface-recessed px-2 py-1 text-xs font-medium text-sand">
            {redactionCount} {redactionCount === 1 ? 'item' : 'items'} redacted
            locally
          </span>
          {downgradedCount > 0 && (
            <span className="rounded-sm border border-sand-border bg-surface-recessed px-2 py-1 text-xs font-medium text-sand">
              {downgradedCount}{' '}
              {downgradedCount === 1 ? 'quote' : 'quotes'} downgraded
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 min-h-36 whitespace-pre-wrap break-words rounded-sm border border-sand-border bg-surface-recessed p-3 text-sm leading-6 text-sand">
        {content}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-sand-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm quote-confirmed" aria-hidden="true" />
          Confirmed Quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm quote-unclear" aria-hidden="true" />
          Unclear / Unverified
        </span>
      </div>
    </section>
  )
}

export default OriginalRequestPanel
