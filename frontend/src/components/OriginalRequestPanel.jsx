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
            range.tone === 'confirmed'
            ? 'bg-[#C2D3B7] text-[#1F3D2B]'
            : 'bg-[#D7BE8F] text-[#342914]'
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
    <section className="rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-6 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">
            Original request
          </h2>
          <p className="mt-1 text-xs text-canvas/75">
            Redacted text submitted for analysis
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-sm bg-accent px-2 py-1 text-xs font-semibold text-black">
            {redactionCount} {redactionCount === 1 ? 'item' : 'items'} redacted
            locally
          </span>
          {downgradedCount > 0 && (
            <span className="rounded-sm border border-[#D6C6A8] bg-[#E9D5AB] px-2 py-1 text-xs font-semibold text-[#342914]">
              {downgradedCount}{' '}
              {downgradedCount === 1 ? 'quote' : 'quotes'} downgraded
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 min-h-36 whitespace-pre-wrap break-words rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4 text-sm leading-relaxed text-canvas">
        {content}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-canvas/75">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-sm bg-[#C2D3B7]"
            aria-hidden="true"
          />
          Confirmed Quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2 rounded-sm bg-[#D7BE8F]"
            aria-hidden="true"
          />
          Unclear / Unverified
        </span>
      </div>
    </section>
  )
}

export default OriginalRequestPanel
