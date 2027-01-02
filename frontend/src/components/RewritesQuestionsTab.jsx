import { useEffect, useRef, useState } from 'react'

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
  P2: 'Nice-to-have',
}

function RewritesQuestionsTab({ unclear, missing, analysisKey }) {
  const [copyMessage, setCopyMessage] = useState('')
  const [pagination, setPagination] = useState({ analysisKey, page: 1 })
  const copyTimeout = useRef(null)
  const rewriteItems = Array.isArray(unclear) ? unclear : []
  const questionItems = Array.isArray(missing) ? missing : []
  const groupedQuestions = QUESTION_GROUPS.map((group) => ({
    group,
    items: questionItems
      .filter(
        (item) =>
          item?.question_group === group &&
          typeof item.client_question === 'string' &&
          item.client_question.trim(),
      )
      .sort(
        (left, right) =>
          (PRIORITY_ORDER[left.priority] ?? 3) -
          (PRIORITY_ORDER[right.priority] ?? 3),
      ),
  }))
  const populatedGroups = groupedQuestions.filter(({ items }) => items.length > 0)
  const questionCount = populatedGroups.reduce(
    (count, { items }) => count + items.length,
    0,
  )
  const pageCount = Math.max(1, Math.ceil(rewriteItems.length / 3))
  const currentPage = pagination.analysisKey === analysisKey
    ? Math.min(pagination.page, pageCount)
    : 1
  const startIndex = (currentPage - 1) * 3
  const visibleRewrites = rewriteItems.slice(startIndex, startIndex + 3)
  const rangeStart = rewriteItems.length > 0 ? startIndex + 1 : 0
  const rangeEnd = Math.min(startIndex + 3, rewriteItems.length)

  useEffect(
    () => () => {
      window.clearTimeout(copyTimeout.current)
    },
    [],
  )

  function showCopyMessage(message, temporary = false) {
    window.clearTimeout(copyTimeout.current)
    setCopyMessage(message)
    if (temporary) {
      copyTimeout.current = window.setTimeout(() => setCopyMessage(''), 2000)
    }
  }

  async function copyAllQuestions() {
    const lines = populatedGroups.flatMap(({ group, items }) => [
      group,
      ...items.map(
        (item) =>
          `- [${item.priority}] ${item.client_question.trim()}`,
      ),
      '',
    ])
    const content = lines.join('\n').trim()
    if (!content) {
      return
    }
    if (!navigator.clipboard?.writeText) {
      showCopyMessage('Clipboard access is unavailable in this browser.')
      return
    }
    try {
      await navigator.clipboard.writeText(content)
      showCopyMessage('Copied!', true)
    } catch {
      showCopyMessage('Could not access the clipboard. Copy questions manually.')
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="rewrites-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h3
            id="rewrites-heading"
            className="font-display text-xl font-semibold text-canvas"
          >
            SUGGESTED REWRITES
          </h3>
          <span className="micro-label text-canvas/70">
            {rewriteItems.length} ITEMS TO REVIEW
          </span>
        </div>
        {rewriteItems.length === 0 ? (
          <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base leading-relaxed text-canvas/75">
            No suggested rewrites were returned.
          </p>
        ) : (
          <ul key={`${currentPage}-${rewriteItems.length}`} className="matrix-page-enter space-y-4">
            {visibleRewrites.map((item, pageIndex) => {
              const index = startIndex + pageIndex
              const rewrite = String(item.suggested_rewrite || '').replace(
                /^Suggested - not fact:\s*/i,
                '',
              )
              return (
                <li
                  key={item.id || `rewrite-${index}`}
                  className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-semibold text-canvas">
                      REWRITE {String(index + 1).padStart(2, '0')}
                    </h4>
                    <span className="rounded-full border border-[#D7BE8F] bg-[#E9D5AB] px-4 py-2 text-sm font-semibold text-[#342914]">
                      {item.issue_type || 'Needs clarification'}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
                      <p className="micro-label text-canvas/70">CLIENT WORDING</p>
                      <p className="mt-2 break-words text-base leading-relaxed text-canvas">
                        {item.source_quote || 'No source quote supplied.'}
                      </p>
                    </div>
                    <div className="rounded-sm border border-accent/40 bg-[#F5EFE2] p-4">
                      <p className="micro-label text-canvas/70">
                        SUGGESTED - NOT FACT
                      </p>
                      <p className="mt-2 break-words text-base leading-relaxed text-canvas">
                        {rewrite || 'No suggested wording supplied.'}
                      </p>
                    </div>
                  </div>
                  {item.undecided_decision && (
                    <p className="mt-4 break-words text-sm leading-relaxed text-canvas/75">
                      <span className="font-semibold">CLARIFY:</span>{' '}
                      {item.undecided_decision}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {rewriteItems.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite" className="text-sm text-canvas/75">
              Showing {rangeStart}-{rangeEnd} of {rewriteItems.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPagination({ analysisKey, page: currentPage - 1 })}
                className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentPage === pageCount}
                onClick={() => setPagination({ analysisKey, page: currentPage + 1 })}
                className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <section
        aria-labelledby="client-questions-heading"
        className="analysis-result-card border-t border-[rgba(31,61,43,0.14)] pt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3
              id="client-questions-heading"
              className="font-display text-xl font-semibold text-canvas"
            >
              CLIENT QUESTIONS
            </h3>
            <p className="mt-2 text-base text-canvas/75">
              Grouped by topic. Resolve P0 blockers first, then P1 and P2.
            </p>
          </div>
          <button
            type="button"
            onClick={copyAllQuestions}
            disabled={questionCount === 0}
            className="rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:text-canvas/60"
          >
            Copy all questions
          </button>
        </div>

        {populatedGroups.length === 0 ? (
          <p className="mt-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base leading-relaxed text-canvas/75">
            No client questions were returned.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {populatedGroups.map(({ group, items }) => (
              <section key={group} aria-labelledby={`group-${group}`}>
                <div className="mb-2 flex items-center gap-2">
                  <h4
                    id={`group-${group}`}
                    className="text-base font-semibold text-canvas"
                  >
                    {group}
                  </h4>
                  <span className="font-mono text-sm text-canvas/70">
                    {items.length}
                  </span>
                </div>
                <ul className="space-y-4">
                  {items.map((item, index) => {
                    const priorityClass =
                      item.priority === 'P0'
                        ? 'border-accent bg-accent-hover text-white'
                        : item.priority === 'P1'
                          ? 'border-canvas bg-canvas text-sand'
                          : 'border-[#D6C6A8] bg-[#D6C6A8] text-canvas'
                    return (
                      <li
                        key={item.id || `${group}-question-${index}`}
                        className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                      >
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-4 py-2 text-sm font-bold ${priorityClass}`}
                          >
                            {item.priority} {PRIORITY_LABELS[item.priority] || 'Important'}
                          </span>
                        </div>
                        <p className="text-base leading-relaxed text-canvas">
                          {item.client_question.trim()}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
        {copyMessage && (
          <p role="status" aria-live="polite" className="mt-4 text-base text-canvas/80">
            {copyMessage}
          </p>
        )}
      </section>
    </div>
  )
}

export default RewritesQuestionsTab
