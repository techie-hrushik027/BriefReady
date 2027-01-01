import { useState } from 'react'

const FIELD_DEFINITIONS = [
  { key: 'summary', label: 'Summary', rows: 3 },
  { key: 'scope', label: 'Scope', rows: 4 },
  { key: 'deliverables', label: 'Deliverables', rows: 4 },
  { key: 'timeline', label: 'Timeline', rows: 3 },
  { key: 'budget', label: 'Budget', input: true },
  { key: 'out_of_scope', label: 'Out of scope', rows: 3 },
]

const RESERVED_KEYS = new Set([
  'brief',
  'editable_brief',
  'project_brief',
  'confirmed',
  'unclear',
  'missing',
  'helpers',
  'detected_view',
  'downgraded_count',
])

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function formatFieldValue(value) {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === 'string' ? item : JSON.stringify(item, null, 2),
      )
      .join('\n')
  }
  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2)
  }
  return String(value)
}

function toFieldLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function createDraft(data) {
  const source = isRecord(data.editable_brief)
    ? data.editable_brief
    : isRecord(data.brief)
      ? data.brief
      : isRecord(data.project_brief)
        ? data.project_brief
        : {}
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []

  const initialDraft = {
    summary: source.summary ?? data.summary ?? '',
    scope:
      source.scope ??
      data.scope ??
      confirmed
        .map((item) => item?.statement)
        .filter(Boolean)
        .join('\n'),
    deliverables:
      source.deliverables ??
      data.deliverables ??
      confirmed
        .filter((item) => item?.category === 'Deliverable')
        .map((item) => item.statement)
        .filter(Boolean)
        .join('\n'),
    timeline:
      source.timeline ??
      data.timeline ??
      confirmed
        .filter((item) => item?.category === 'Date')
        .map((item) => item.statement)
        .filter(Boolean)
        .join('\n'),
    budget: source.budget ?? data.budget ?? '',
    out_of_scope:
      source.out_of_scope ?? data.out_of_scope ?? data.outOfScope ?? '',
  }

  for (const record of [source, data]) {
    for (const [key, value] of Object.entries(record)) {
      if (
        RESERVED_KEYS.has(key) ||
        Object.hasOwn(initialDraft, key) ||
        value === null ||
        value === undefined
      ) {
        continue
      }
      initialDraft[key] = value
    }
  }

  return Object.fromEntries(
    Object.entries(initialDraft).map(([key, value]) => [
      key,
      formatFieldValue(value),
    ]),
  )
}

function toMarkdown(draft) {
  return Object.entries(draft)
    .map(
      ([key, value]) =>
        `## ${toFieldLabel(key)}\n\n${value.trim() || '_Not provided._'}`,
    )
    .join('\n\n')
}

function EditableBriefTab({ data }) {
  const [draftState, setDraftState] = useState(() => ({
    data,
    values: createDraft(data),
  }))
  const [noticeState, setNoticeState] = useState({ data, message: '' })
  const draft =
    draftState.data === data ? draftState.values : createDraft(data)
  const notice = noticeState.data === data ? noticeState.message : ''
  const fields = Object.keys(draft).map((key) => {
    const definition = FIELD_DEFINITIONS.find((field) => field.key === key)
    return (
      definition || {
        key,
        label: toFieldLabel(key),
        rows: 3,
      }
    )
  })

  function updateField(key, value) {
    setDraftState({
      data,
      values: { ...draft, [key]: value },
    })
  }

  function showNotice(message) {
    setNoticeState({ data, message })
  }

  async function copyMarkdown() {
    if (!navigator.clipboard?.writeText) {
      showNotice('Clipboard access is unavailable in this browser.')
      return
    }
    try {
      await navigator.clipboard.writeText(toMarkdown(draft))
      showNotice('Markdown copied.')
    } catch {
      showNotice('Could not access the clipboard. Select and copy the brief.')
    }
  }

  function downloadMarkdown() {
    let objectUrl
    try {
      const file = new Blob([toMarkdown(draft)], {
        type: 'text/markdown;charset=utf-8',
      })
      objectUrl = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = 'briefready-brief.md'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      showNotice('Brief downloaded as Markdown.')
    } catch {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
      showNotice('Could not create the Markdown download.')
    }
  }

  function resetDraft() {
    setDraftState({ data, values: createDraft(data) })
    showNotice('Draft reset to the analysis output.')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-canvas">
            Editable project brief
          </h3>
          <p className="mt-1 text-sm text-canvas/75">
            Changes stay in this browser session.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyMarkdown}
            className="rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-xs font-semibold text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Copy as Markdown
          </button>
          <button
            type="button"
            onClick={downloadMarkdown}
            className="rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-xs font-semibold text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Download .md brief
          </button>
          <button
            type="button"
            onClick={resetDraft}
            className="rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-xs font-semibold text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Reset to AI draft
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {fields.map((field) => (
          <label
            key={field.key}
            htmlFor={`brief-${field.key}`}
            className="block space-y-1.5"
          >
            <span className="text-sm font-semibold text-canvas">
              {field.label}
            </span>
            {field.input ? (
              <input
                id={`brief-${field.key}`}
                type="text"
                value={draft[field.key]}
                onChange={(event) =>
                  updateField(field.key, event.target.value)
                }
                placeholder="No value provided"
                className="w-full rounded-sm border border-[#D6C6A8] bg-[#F5EFE2] px-3 py-2.5 text-sm text-canvas placeholder:text-canvas/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              />
            ) : (
              <textarea
                id={`brief-${field.key}`}
                rows={field.rows}
                value={draft[field.key]}
                onChange={(event) =>
                  updateField(field.key, event.target.value)
                }
                placeholder="No value provided"
                className="w-full resize-y rounded-sm border border-[#D6C6A8] bg-[#F5EFE2] px-3 py-2.5 text-sm leading-relaxed text-canvas placeholder:text-canvas/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              />
            )}
          </label>
        ))}
      </div>

      <div
        role="note"
        className="border-t border-[rgba(31,61,43,0.14)] pt-4 text-sm leading-relaxed text-canvas/80"
      >
        Human review is required before using this brief for scoping or billing.
      </div>
      {notice && (
        <p role="status" aria-live="polite" className="text-sm text-canvas/80">
          {notice}
        </p>
      )}
    </div>
  )
}

export default EditableBriefTab
