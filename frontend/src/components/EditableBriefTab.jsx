import { useEffect, useRef, useState } from 'react'

function createEditorState(data) {
  const deliverables = Array.isArray(data.draft_brief?.confirmed_deliverables)
    ? data.draft_brief.confirmed_deliverables
    : []
  const makeVsBuy = Array.isArray(data.expert_helpers?.make_vs_buy)
    ? data.expert_helpers.make_vs_buy
    : []

  return {
    data,
    checked: deliverables.map((item) => Boolean(item.checked)),
    choices: makeVsBuy.map((item) => item.recommendation || 'Buy'),
  }
}

function EditableBriefTab({ data }) {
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
  const tbcFields = Array.isArray(brief.tbc_fields) ? brief.tbc_fields : []
  const helpers = data.expert_helpers || {}
  const makeVsBuy = Array.isArray(helpers.make_vs_buy) ? helpers.make_vs_buy : []
  const roughFp = helpers.rough_fp || {}

  useEffect(
    () => () => {
      window.clearTimeout(noticeTimeout.current)
    },
    [],
  )

  function updateEditor(nextState) {
    setEditorState({ ...nextState, data })
  }

  function updateDeliverable(index, checked) {
    const values = [...current.checked]
    values[index] = checked
    updateEditor({ ...current, checked: values })
  }

  function updateRecommendation(index, recommendation) {
    const choices = [...current.choices]
    choices[index] = recommendation
    updateEditor({ ...current, choices })
  }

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

  function resetToAnalysis() {
    setEditorState(createEditorState(data))
    showNotice('Editable selections reset to the analysis output.')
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
      ...deliverables.map(
        (item, index) =>
          `- [${current.checked[index] ? 'x' : ' '}] ${item.text}`,
      ),
      '',
      '## To be confirmed',
      ...tbcFields.map((field) => `- ${field}`),
      '',
      '## Make or buy',
      ...makeVsBuy.map(
        (item, index) =>
          `- ${item.item}: ${current.choices[index] || item.recommendation}`,
      ),
      '',
      '## Function point estimate',
      `Complexity: ${roughFp.complexity || 'Not provided'}`,
      `Unadjusted function points: ${roughFp.ufp_estimate ?? 'Not provided'}`,
      roughFp.note || '',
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
              className="font-display text-lg font-semibold text-canvas"
            >
              Editable project brief
            </h3>
            <p className="mt-2 text-base leading-relaxed text-canvas/75">
              Selections and edits remain in React state in this tab.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyMarkdown}
              className="rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Copy as Markdown
            </button>
            <button
              type="button"
              onClick={downloadMarkdown}
              className="rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Download .md brief
            </button>
            <button
              type="button"
              onClick={resetToAnalysis}
              className="rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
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
        <h3
          id="deliverables-heading"
          className="font-display text-base font-semibold text-canvas"
        >
          Confirmed deliverables
        </h3>
        {deliverables.length === 0 ? (
          <p className="mt-2 text-base text-canvas/75">
            No confirmed deliverables were returned.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {deliverables.map((item, index) => (
              <li key={item.id || `deliverable-${index}`}>
                <label className="flex items-start gap-2 text-base leading-relaxed text-canvas">
                  <input
                    type="checkbox"
                    checked={Boolean(current.checked[index])}
                    onChange={(event) =>
                      updateDeliverable(index, event.target.checked)
                    }
                    className="mt-2 size-4 accent-[#8B5CF6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  />
                  <span>{item.text}</span>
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
          className="font-display text-base font-semibold text-canvas"
        >
          To be confirmed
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

      <section
        aria-labelledby="expert-helpers-heading"
        className="analysis-result-card space-y-6 border-t border-[rgba(31,61,43,0.14)] pt-6"
      >
        <h3
          id="expert-helpers-heading"
          className="font-display text-lg font-semibold text-canvas"
        >
          Expert helpers
        </h3>
        <div className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
          <p className="text-base font-semibold text-canvas">
            Suggested SDLC model: {helpers.sdlc_suggestion?.model || 'Not provided'}
          </p>
          <p className="mt-2 text-base leading-relaxed text-canvas/80">
            {helpers.sdlc_suggestion?.reason || 'No rationale provided.'}
          </p>
        </div>

        <div>
          <h4 className="text-base font-semibold text-canvas">
            Make or buy decisions
          </h4>
          {makeVsBuy.length === 0 ? (
            <p className="mt-2 text-base text-canvas/75">
              No make or buy suggestions were returned.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[rgba(31,61,43,0.14)]">
              {makeVsBuy.map((item, index) => {
                const choice = current.choices[index] || item.recommendation
                const id = item.req_id || `make-buy-${index}`
                return (
                  <li key={id} className="interactive-card py-4 first:pt-0">
                    <p className="text-base font-medium text-canvas">
                      {item.item}
                    </p>
                    <p className="mt-2 text-base leading-relaxed text-canvas/80">
                      {item.reason}
                    </p>
                    <fieldset className="mt-4">
                      <legend className="text-sm font-medium text-canvas/75">
                        Build in-house?
                      </legend>
                      <div className="mt-2 flex gap-2">
                        {[
                          { label: 'Yes', value: 'Make' },
                          { label: 'No', value: 'Buy' },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            aria-pressed={choice === option.value}
                            onClick={() =>
                              updateRecommendation(index, option.value)
                            }
                            className={`rounded-sm border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
                              choice === option.value
                                ? 'border-accent bg-accent text-white'
                                : 'border-[rgba(31,61,43,0.2)] text-canvas hover:bg-[#F5EFE2]'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
          <p className="text-base font-semibold text-canvas">
            Rough function point estimate: {roughFp.complexity || 'Not provided'}
          </p>
          <p className="mt-2 text-base leading-relaxed text-canvas/80">
            {roughFp.ufp_estimate ?? 'Not provided'} unadjusted function points.
            {' '}{roughFp.note || 'No estimate note provided.'}
          </p>
          <p className="micro-label mt-2 text-canvas/70">
            Starter stack
          </p>
          {Array.isArray(roughFp.starter_stack) &&
          roughFp.starter_stack.length > 0 ? (
            <ul className="mt-2 list-disc pl-4 text-base leading-relaxed text-canvas">
              {roughFp.starter_stack.map((tool, index) => (
                <li key={`${tool}-${index}`}>{tool}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-base text-canvas/75">Not provided.</p>
          )}
        </div>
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
