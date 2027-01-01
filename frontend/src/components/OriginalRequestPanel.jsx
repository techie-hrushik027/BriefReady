function getRedactionRanges(redactedText, redactionMap) {
  const ranges = []
  for (const match of redactedText.matchAll(/\[REDACTED_\d+\]/g)) {
    const original = redactionMap?.[match[0]]
    if (typeof original === 'string') {
      ranges.push({
        start: match.index,
        end: match.index + match[0].length,
        originalLength: original.length,
      })
    }
  }
  return ranges
}

function pythonOffsetToJsOffset(text, offset) {
  let codePoints = 0
  let utf16Offset = 0
  for (const character of text) {
    if (codePoints >= offset) {
      break
    }
    codePoints += 1
    utf16Offset += character.length
  }
  return utf16Offset
}

function mapRedactedOffset(offset, bias, redactionRanges) {
  let delta = 0
  for (const range of redactionRanges) {
    if (offset < range.start) {
      break
    }
    const redactedLength = range.end - range.start
    if (offset === range.start) {
      return range.start + delta
    }
    if (offset < range.end) {
      return range.start + delta + (bias === 'end' ? range.originalLength : 0)
    }
    delta += range.originalLength - redactedLength
  }
  return offset + delta
}

function collectHighlightRanges(
  redactedText,
  originalText,
  redactionMap,
  confirmed,
  unclear,
) {
  const replacements = getRedactionRanges(redactedText, redactionMap)
  const items = [
    ...(Array.isArray(confirmed)
      ? confirmed.map((item) => ({ item, tone: 'confirmed' }))
      : []),
    ...(Array.isArray(unclear)
      ? unclear.map((item) => ({ item, tone: 'unclear' }))
      : []),
  ]
  const ranges = []

  for (const { item, tone } of items) {
    const span = item?.highlight_span
    if (
      !Number.isInteger(span?.start) ||
      !Number.isInteger(span?.end) ||
      span.start < 0 ||
      span.end <= span.start
    ) {
      continue
    }

    const redactedStart = pythonOffsetToJsOffset(redactedText, span.start)
    const redactedEnd = pythonOffsetToJsOffset(redactedText, span.end)
    const start = mapRedactedOffset(redactedStart, 'start', replacements)
    const end = mapRedactedOffset(redactedEnd, 'end', replacements)
    if (start >= 0 && end > start && start < originalText.length) {
      ranges.push({
        start,
        end: Math.min(end, originalText.length),
        tones: new Set([tone]),
      })
    }
  }

  ranges.sort((left, right) => left.start - right.start || right.end - left.end)
  const merged = []
  for (const range of ranges) {
    const previous = merged.at(-1)
    if (previous && range.start < previous.end) {
      previous.end = Math.max(previous.end, range.end)
      for (const tone of range.tones) {
        previous.tones.add(tone)
      }
    } else {
      merged.push(range)
    }
  }
  return merged
}

function OriginalRequestPanel({
  originalText,
  redactedText,
  redactionMap,
  redactionCount = 0,
  downgradedCount = 0,
  confirmed,
  unclear,
}) {
  const safeOriginalText = typeof originalText === 'string' ? originalText : ''
  const safeRedactedText = typeof redactedText === 'string' ? redactedText : ''
  const ranges = collectHighlightRanges(
    safeRedactedText,
    safeOriginalText,
    redactionMap,
    confirmed,
    unclear,
  )
  const content = []
  let cursor = 0

  for (const range of ranges) {
    if (range.start > cursor) {
      content.push(safeOriginalText.slice(cursor, range.start))
    }
    const toneClass =
      range.tones.has('unclear')
        ? 'bg-[#D7BE8F] text-[#342914]'
        : 'bg-[#C2D3B7] text-[#1F3D2B]'
    content.push(
      <mark
        key={`${range.start}:${range.end}`}
        className={`rounded-sm ${toneClass}`}
      >
        {safeOriginalText.slice(range.start, range.end)}
      </mark>,
    )
    cursor = range.end
  }
  if (cursor < safeOriginalText.length) {
    content.push(safeOriginalText.slice(cursor))
  }

  return (
    <section className="rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-4 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-6 lg:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">
            ORIGINAL REQUEST
          </h2>
          <p className="mt-1 text-xs text-canvas/75">
            Displayed locally. Only the redacted version was sent for analysis.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {redactionCount > 0 && (
            <span className="rounded-sm bg-accent px-2 py-1 text-xs font-semibold text-white">
              {redactionCount} {redactionCount === 1 ? 'item' : 'items'} masked
              locally
            </span>
          )}
          {downgradedCount > 0 && (
            <span className="rounded-sm border border-[#D6C6A8] bg-[#E9D5AB] px-2 py-1 text-xs font-semibold text-[#342914]">
              {downgradedCount}{' '}
              {downgradedCount === 1 ? 'quote' : 'quotes'} failed quote lock
            </span>
          )}
        </div>
      </div>
      {redactionCount > 0 && (
        <p className="mt-2 text-sm leading-relaxed text-canvas/75">
          Email addresses, phone numbers, and common access tokens are masked
          to reduce exposure before analysis.
        </p>
      )}

      <div className="mt-4 min-h-36 whitespace-pre-wrap break-words rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-sm leading-relaxed text-canvas">
        {safeOriginalText
          ? content.length > 0
            ? content
            : safeOriginalText
          : 'Submit a request to preview the original message.'}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-canvas/75">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-[#C2D3B7]" aria-hidden="true" />
          Confirmed quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-[#D7BE8F]" aria-hidden="true" />
          Unclear or unverified quote
        </span>
      </div>
    </section>
  )
}

export default OriginalRequestPanel
