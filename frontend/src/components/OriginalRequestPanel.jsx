function findQuoteRanges(text, confirmed, unclear) {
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
    if (typeof quote !== 'string' || !quote) {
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

function OriginalRequestPanel({
  redactedText,
  confirmed,
  unclear,
  redactionCount = 0,
  downgradedCount = 0,
}) {
  const ranges = findQuoteRanges(redactedText, confirmed, unclear)
  let content

  if (!redactedText) {
    content = (
      <p className="text-sm leading-6 text-slate-500">
        Submit a request to preview the redacted text sent for analysis.
      </p>
    )
  } else if (!ranges || ranges.length === 0) {
    content = <>{redactedText}</>
  } else {
    const parts = []
    let cursor = 0
    for (const range of ranges) {
      if (range.start > cursor) {
        parts.push(redactedText.slice(cursor, range.start))
      }
      parts.push(
        <mark
          key={`${range.start}:${range.end}:${range.tone}`}
          className={`rounded px-0.5 ${
            range.tone === 'confirmed'
              ? 'bg-emerald-500/20 text-emerald-200'
              : 'bg-amber-500/20 text-amber-200'
          }`}
        >
          {redactedText.slice(range.start, range.end)}
        </mark>,
      )
      cursor = range.end
    }
    if (cursor < redactedText.length) {
      parts.push(redactedText.slice(cursor))
    }
    content = <>{parts}</>
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/40 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Original request
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Redacted text submitted for analysis
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-2.5 py-1 text-[11px] font-medium text-cyan-100/80">
            {redactionCount} {redactionCount === 1 ? 'item' : 'items'} redacted
            locally
          </span>
          {downgradedCount > 0 && (
            <span className="rounded-full border border-amber-300/15 bg-amber-300/[0.06] px-2.5 py-1 text-[11px] font-medium text-amber-100/80">
              {downgradedCount}{' '}
              {downgradedCount === 1 ? 'quote' : 'quotes'} downgraded
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 min-h-36 whitespace-pre-wrap break-words rounded-xl border border-white/[0.07] bg-slate-950/70 p-4 text-sm leading-6 text-slate-300">
        {content}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-sm bg-emerald-400/70" />
          Confirmed Quote
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="size-2 rounded-sm bg-amber-400/70" />
          Unclear / Unverified
        </span>
      </div>
    </section>
  )
}

export default OriginalRequestPanel
