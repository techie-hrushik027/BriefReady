import { useState } from 'react'

const QUESTION_GROUPS = [
  'Budget',
  'Timeline',
  'Compliance',
  'Hosting',
  'Ownership',
]
const PRIORITY_ORDER = { P0: 0, P1: 1, P2: 2 }
const PRIORITY_LABELS = {
  P0: 'Blocker',
  P1: 'Important',
  P2: 'Nice to clarify',
}

function RewritesQuestionsTab({ unclear, missing }) {
  const [copyMessage, setCopyMessage] = useState('')
  const rewriteItems = Array.isArray(unclear) ? unclear : []
  const questionItems = Array.isArray(missing) ? missing : []
  const groupedQuestions = QUESTION_GROUPS.map((group) => ({
    group,
    items: questionItems
      .filter((item) => item?.question_group === group)
      .sort(
        (left, right) =>
          (PRIORITY_ORDER[left.priority] ?? 3) -
          (PRIORITY_ORDER[right.priority] ?? 3),
      ),
  }))

  async function copyAllQuestions() {
    const lines = groupedQuestions.flatMap(({ group, items }) => [
      group,
      ...items.map(
        (item) =>
          `- [${item.priority}] ${item.client_question || 'Question not provided.'}`,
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
            {rewriteItems.map((item, index) => {
              const rewrite = String(item.suggested_rewrite || '').replace(
                /^Suggested - not fact:\s*/i,
                '',
              )
              return (
                <li
                  key={item.id || `rewrite-${index}`}
                  className="grid gap-3 py-4 first:pt-0 md:grid-cols-2"
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-canvas/70">
                      Original wording
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-canvas">
                      {item.source_quote || 'No source quote supplied.'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-canvas/70">
                      <span className="font-mono normal-case tracking-normal">
                        Suggested - not fact:
                      </span>
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-canvas">
                      {rewrite || 'No suggested wording supplied.'}
                    </p>
                  </div>
                </li>
              )
            })}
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
              Grouped by topic and ordered by priority.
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
          {groupedQuestions.map(({ group, items }) => (
            <section key={group} aria-labelledby={`group-${group}`}>
              <div className="mb-2 flex items-center gap-2">
                <h4
                  id={`group-${group}`}
                  className="text-sm font-semibold text-canvas"
                >
                  {group}
                </h4>
                <span className="font-mono text-xs text-canvas/70">
                  {items.length}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="text-sm leading-relaxed text-canvas/70">
                  No questions in this group.
                </p>
              ) : (
                <ul className="space-y-2">
                  {items.map((item, index) => (
                    <li
                      key={item.id || `${group}-question-${index}`}
                      className="border-b border-[rgba(31,61,43,0.14)] pb-2 last:border-b-0"
                    >
                      <div className="mb-1 flex items-center gap-2">
                        <span
                          className={`rounded-sm px-2 py-1 text-[11px] font-bold ${
                            item.priority === 'P0'
                              ? 'bg-accent text-white'
                              : 'border border-[rgba(31,61,43,0.16)] text-canvas'
                          }`}
                        >
                          {item.priority}
                        </span>
                        <span className="text-xs text-canvas/70">
                          {PRIORITY_LABELS[item.priority] || 'Priority'}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-canvas">
                        {item.client_question || 'Question not provided.'}
                      </p>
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
