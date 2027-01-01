import { useState } from 'react'

const PRIORITIES = [
  { value: 'P0', label: 'Blocker' },
  { value: 'P1', label: 'Important' },
  { value: 'P2', label: 'Nice to clarify' },
]

function RewritesQuestionsTab({ unclear, missing }) {
  const [copyMessage, setCopyMessage] = useState('')
  const rewriteItems = Array.isArray(unclear) ? unclear : []
  const questionItems = Array.isArray(missing) ? missing : []
  const groupedQuestions = PRIORITIES.map((priority) => ({
    ...priority,
    items: questionItems.filter(
      (item) => String(item?.priority || '').toUpperCase() === priority.value,
    ),
  }))

  async function copyAllQuestions() {
    const lines = groupedQuestions.flatMap(({ value, label, items }) => [
      `${value} (${label})`,
      ...items.map(
        (item) => `- ${item.client_question || 'Question not provided.'}`,
      ),
      '',
    ])
    const content = lines.join('\n').trim()
    if (!content) {
      return
    }
    if (!navigator.clipboard?.writeText) {
      setCopyMessage('Clipboard access is unavailable in this browser.')
      return
    }
    try {
      await navigator.clipboard.writeText(content)
      setCopyMessage('Client questions copied.')
    } catch {
      setCopyMessage('Could not access the clipboard. Copy questions manually.')
    }
  }

  return (
    <div className="space-y-7">
      <section aria-labelledby="rewrites-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3
            id="rewrites-heading"
            className="font-display text-lg font-semibold text-canvas"
          >
            Suggested rewrites
          </h3>
          <span className="text-xs text-canvas/70">
            {rewriteItems.length} items
          </span>
        </div>
        {rewriteItems.length === 0 ? (
          <p className="text-sm leading-relaxed text-canvas/75">
            No suggested rewrites were returned.
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(31,61,43,0.14)]">
            {rewriteItems.map((item, index) => (
              <li
                key={item.req_id || `rewrite-${index}`}
                className="grid gap-3 py-4 first:pt-0 md:grid-cols-2"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-canvas/70">
                    Before
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-canvas">
                    {item.exact_quote || 'No source quote supplied.'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-canvas/70">
                    Suggested rewrite
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-canvas">
                    {item.suggested_rewrite || 'No rewrite supplied.'}
                  </p>
                  {item.rewrite_note && (
                    <p className="mt-1 text-xs text-canvas/70">
                      {item.rewrite_note}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="client-questions-heading"
        className="border-t border-[rgba(31,61,43,0.14)] pt-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3
              id="client-questions-heading"
              className="font-display text-lg font-semibold text-canvas"
            >
              Client questions
            </h3>
            <p className="mt-1 text-sm text-canvas/75">
              Grouped by the decision priority.
            </p>
          </div>
          <button
            type="button"
            onClick={copyAllQuestions}
            disabled={questionItems.length === 0}
            className="rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-xs font-semibold text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-canvas/60"
          >
            Copy all questions
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {groupedQuestions.map(({ value, label, items }) => (
            <section key={value} aria-labelledby={`priority-${value}`}>
              <div className="mb-2 flex items-center gap-2">
                <h4 id={`priority-${value}`} className="text-sm font-semibold text-canvas">
                  {label}
                </h4>
                <span
                  className={`rounded-sm px-2 py-1 text-[11px] font-bold ${
                    value === 'P0'
                      ? 'bg-accent text-black'
                      : 'border border-[rgba(31,61,43,0.16)] text-canvas'
                  }`}
                >
                  {value}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="text-sm leading-relaxed text-canvas/70">
                  No questions at this priority.
                </p>
              ) : (
                <ul className="space-y-2">
                  {items.map((item, index) => (
                    <li
                      key={item.req_id || `${value}-question-${index}`}
                      className="border-b border-[rgba(31,61,43,0.14)] pb-2 text-sm leading-relaxed text-canvas last:border-b-0"
                    >
                      {item.client_question || 'Question not provided.'}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
        {copyMessage && (
          <p role="status" aria-live="polite" className="mt-3 text-sm text-canvas/80">
            {copyMessage}
          </p>
        )}
      </section>
    </div>
  )
}

export default RewritesQuestionsTab
