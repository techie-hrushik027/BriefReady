import { useEffect, useRef, useState } from 'react'

function createEditorState(data) {
  const deliverables = Array.isArray(data.draft_brief?.confirmed_deliverables)
    ? data.draft_brief.confirmed_deliverables
    : []

  return {
    data,
    checked: deliverables.map((item) => Boolean(item.checked)),
  }
}

function EditableBriefTab({ data, onResetHelpers = () => {} }) {
  const [editorState, setEditorState] = useState(() => createEditorState(data))
  const [noticeState, setNoticeState] = useState({ data, message: '' })
  const noticeTimeout = useRef(null)
  const current =
    editorState.data === data ? editorState : createEditorState(data)
  const notice = noticeState.data === data ? noticeState.message : ''
  const brief = data.draft_brief || {}
  const deliverables = Array.isArray(brief.confirmed_deliverables)
    ? brief.confirmed_deliverables
    : []
  const confirmedItems = Array.isArray(data.confirmed) ? data.confirmed : []
  const tbcFields = Array.isArray(brief.tbc_fields) ? brief.tbc_fields : []
  const selectedCount = current.checked.filter(Boolean).length

  function getDeliverableText(item) {
    const confirmedItem = confirmedItems.find(
      (candidate) => candidate.id === item.id,
    )
    return (
      confirmedItem?.normalized_requirement ||
      item.normalized_requirement ||
      item.text ||
      ''
    )
  }

  useEffect(
    () => () => {
      window.clearTimeout(noticeTimeout.current)
    },
    [],
  )

  function showNotice(message, temporary = false) {
    window.clearTimeout(noticeTimeout.current)
    setNoticeState({ data, message })
    if (temporary) {
      noticeTimeout.current = window.setTimeout(() => {
        setNoticeState((currentNotice) =>
          currentNotice.data === data
            ? { ...currentNotice, message: '' }
            : currentNotice,
        )
      }, 2000)
    }
  }

  function updateDeliverable(index, checked) {
    const values = [...current.checked]
    values[index] = checked
    setEditorState({ ...current, checked: values, data })
  }

  function resetToAnalysis() {
    setEditorState(createEditorState(data))
    onResetHelpers()
    showNotice('Editable brief reset to the analysis output.')
  }

  function createMarkdown() {
    return [
      '# Project brief',
      '',
      '## Summary',
      '',
      brief.summary || 'Not provided.',
      '',
      '## Confirmed deliverables',
      ...deliverables
        .filter((_, index) => current.checked[index])
        .map((item) => `- ${getDeliverableText(item)}`),
      '',
      '## To be confirmed',
      ...tbcFields.map((field) => `- ${field}`),
    ].join('\n')
  }

  function createPlainText() {
    const removeMarkdownFormatting = (value) =>
      String(value || '')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/__(.*?)__/g, '$1')
        .replace(/~~(.*?)~~/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .trim()
    const selectedDeliverables = deliverables
      .filter((_, index) => current.checked[index])
      .map((item) => removeMarkdownFormatting(getDeliverableText(item)))
    const openDecisions = tbcFields.map(removeMarkdownFormatting)

    return [
      'Project brief',
      '',
      'Selected deliverables',
      ...(selectedDeliverables.length ? selectedDeliverables : ['None selected.']),
      '',
      'Open decisions',
      ...(openDecisions.length ? openDecisions : ['None.']),
    ].join('\n')
  }

  async function copyMarkdown() {
    if (!navigator.clipboard?.writeText) {
      showNotice('Clipboard access is unavailable in this browser.')
      return
    }
    try {
      await navigator.clipboard.writeText(createMarkdown())
      showNotice('Copied!', true)
    } catch {
      showNotice('Could not access the clipboard. Select and copy the brief.')
    }
  }

  async function copyPlainText() {
    if (!navigator.clipboard?.writeText) {
      showNotice('Clipboard access is unavailable in this browser.')
      return
    }
    try {
      await navigator.clipboard.writeText(createPlainText())
      showNotice('Copied!', true)
    } catch {
      showNotice('Could not access the clipboard. Select and copy the brief.')
    }
  }

  function downloadMarkdown() {
    let objectUrl
    try {
      const file = new Blob([createMarkdown()], {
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
      showNotice('Downloaded!', true)
    } catch {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
      showNotice('Could not create the Markdown download.')
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="editable-brief-heading"
        className="analysis-result-card"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3
              id="editable-brief-heading"
              className="font-display text-xl font-semibold text-canvas"
            >
              EDITABLE PROJECT BRIEF
            </h3>
            <p className="mt-2 text-base leading-relaxed text-canvas/75">
              Confirm deliverables and copy or download the working brief.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyMarkdown}
              className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Copy as Markdown
            </button>
            <button
              type="button"
              onClick={copyPlainText}
              className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Copy as text
            </button>
            <button
              type="button"
              onClick={downloadMarkdown}
              className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Download .md brief
            </button>
            <button
              type="button"
              onClick={resetToAnalysis}
              className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Reset selections
            </button>
          </div>
        </div>
        <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-canvas">
          {brief.summary || 'No summary was provided.'}
        </p>
      </section>

      <section
        aria-labelledby="deliverables-heading"
        className="analysis-result-card border-t border-[rgba(31,61,43,0.14)] pt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3
            id="deliverables-heading"
            className="font-display text-lg font-semibold text-canvas"
          >
            CONFIRMED DELIVERABLES
          </h3>
          <span
            aria-live="polite"
            aria-atomic="true"
            className="rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas"
          >
            {selectedCount} of {deliverables.length} selected for export
          </span>
        </div>
        {deliverables.length === 0 ? (
          <p className="mt-2 text-base text-canvas/75">
            No confirmed deliverables were returned.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {deliverables.map((item, index) => (
              <li key={item.id || `deliverable-${index}`}>
                <label className="flex cursor-pointer items-start gap-2 text-base leading-relaxed text-canvas">
                  <input
                    type="checkbox"
                    checked={Boolean(current.checked[index])}
                    onChange={(event) =>
                      updateDeliverable(index, event.target.checked)
                    }
                    className="mt-2 size-4 cursor-pointer accent-[#8B5CF6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={
                        current.checked[index]
                          ? 'break-words'
                          : 'break-words text-canvas/55 line-through'
                      }
                    >
                      {getDeliverableText(item)}
                    </span>
                    {!current.checked[index] && (
                      <span className="mt-2 block text-sm text-canvas/65">
                        Excluded from export
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="tbc-fields-heading"
        className="analysis-result-card border-t border-[rgba(31,61,43,0.14)] pt-6"
      >
        <h3
          id="tbc-fields-heading"
          className="font-display text-lg font-semibold text-canvas"
        >
          OPEN DECISIONS TO CONFIRM
        </h3>
        {tbcFields.length === 0 ? (
          <p className="mt-2 text-base text-canvas/75">
            No additional fields were marked for confirmation.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-2 pl-4 text-base leading-relaxed text-canvas">
            {tbcFields.map((field, index) => (
              <li key={`${field}-${index}`}>{field}</li>
            ))}
          </ul>
        )}
      </section>

      <p
        role="note"
        className="border-t border-[rgba(31,61,43,0.14)] pt-4 text-base leading-relaxed text-canvas/80"
      >
        Human review is required before using this draft for scoping or billing.
      </p>
      {notice && (
        <p role="status" aria-live="polite" className="text-base text-canvas/80">
          {notice}
        </p>
      )}
    </div>
  )
}

export default EditableBriefTab
