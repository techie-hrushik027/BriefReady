import { useRef, useState } from 'react'

const REQUIREMENT_TABS = [
  { id: 'confirmed', label: 'CONFIRMED' },
  { id: 'unclear', label: 'NEEDS CLARIFICATION' },
  { id: 'missing', label: 'OPEN DECISIONS' },
]

const PRIORITY_LABELS = {
  P0: 'Blocker',
  P1: 'Important',
  P2: 'Nice-to-have',
}

const ISSUE_EXPLANATIONS = {
  Ambiguous: 'The wording could reasonably mean more than one thing.',
  Missing: 'A decision needed to define this request was not included.',
  Incomplete: 'The statement leaves out detail needed to act on it.',
  Conflicting: 'This statement conflicts with another detail in the request.',
  Unverifiable: 'Contains subjective or unmeasurable claims without a specific number or acceptance target.',
  UnverifiableQuote: 'This wording could not be matched exactly to the original message.',
}

const CERTAINTY_HELP =
  'Certainty (-1.0 to +1.0) is the system’s confidence that its interpretation is supported by the wording and checks. It is not client approval. Below +0.50 needs human review.'

function getCertainty(value) {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function CertaintyBadge({ value }) {
  const certainty = getCertainty(value)
  if (certainty === null) {
    return (
      <span className="inline-flex rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm text-canvas">
        Certainty: Not provided
      </span>
    )
  }
  const level =
    certainty < 0.5 ? 'Low' : certainty >= 0.75 ? 'High' : 'Medium'
  return (
    <span
      title={CERTAINTY_HELP}
      className="inline-flex rounded-full border border-[rgba(31,61,43,0.2)] bg-sand px-4 py-2 text-sm font-semibold text-canvas"
    >
      Certainty: {level} ({certainty.toFixed(2)})
    </span>
  )
}

function getFlaggedTerms(item) {
  const directTerms = Array.isArray(item.flagged_terms)
    ? item.flagged_terms
    : typeof item.vague_term === 'string' && item.vague_term.trim()
      ? [item.vague_term]
      : []
  const vagueRules = Array.isArray(item.triggered_rules)
    ? item.triggered_rules.filter((rule) => /^VAGUE_/i.test(rule))
    : []
  const terms = [...directTerms, ...vagueRules]
    .map((term) =>
      String(term)
        .replace(/^(?:VAGUE[_ -]?)+/i, '')
        .replace(/_/g, ' ')
        .trim(),
    )
    .filter(Boolean)

  return [...new Set(terms.map((term) => term.toLowerCase()))]
}

function getWhyUnclear(item) {
  if (item.triggered_rules?.includes('QUESTION_NOT_CONFIRMED')) {
    return (
      item.undecided_decision ||
      'The source wording is a question, so the intended behavior is not confirmed.'
    )
  }
  return (
    ISSUE_EXPLANATIONS[item.issue_type] ||
    item.undecided_decision ||
    'The statement needs clarification before it can be confirmed.'
  )
}

function getStatement(item, status) {
  if (status === 'Confirmed') {
    return (
      item.normalized_requirement ||
      item.statement ||
      item.source_quote ||
      'Statement not provided.'
    )
  }
  if (status === 'Unclear') {
    return (
      item.normalized_requirement ||
      item.source_quote ||
      item.statement ||
      'Statement not provided.'
    )
  }
  return (
    item.client_question ||
    item.decision_unsettled ||
    item.category ||
    'Decision not provided.'
  )
}

function TechnicalDetails({ item }) {
  const rules = Array.isArray(item.triggered_rules) ? item.triggered_rules : []
  return (
    <details className="mt-4 rounded-sm border border-[rgba(31,61,43,0.14)] p-4">
      <summary className="cursor-pointer rounded-sm py-2 text-sm font-semibold text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
        Technical details
      </summary>
      <div className="mt-2 space-y-2 break-words text-sm leading-relaxed text-canvas/75">
        <p>
          <span className="font-semibold">Triggered rules:</span>{' '}
          {rules.length > 0 ? rules.join(', ') : 'None recorded.'}
        </p>
        <p>
          <span className="font-semibold">Reasoning trace:</span>{' '}
          {item.reasoning_trace || 'None recorded.'}
        </p>
      </div>
    </details>
  )
}

function ExtractedStatementSummary({ confirmed, unclear, missing }) {
  const allStatements = [
    ...confirmed.map((item, index) => ({
      item,
      status: 'Confirmed',
      key: item.id || `confirmed-${index}`,
    })),
    ...unclear.map((item, index) => ({
      item,
      status: 'Unclear',
      key: item.id || `unclear-${index}`,
    })),
    ...missing.map((item, index) => ({
      item,
      status: 'Missing',
      key: item.id || `missing-${index}`,
    })),
  ]
  const reviewCount = allStatements.length
  const statementCount = confirmed.length + unclear.length

  return (
    <section
      aria-labelledby="extracted-statements-heading"
      className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
    >
      <p className="micro-label text-canvas/70">ANALYSIS SUMMARY</p>
      <h3
        id="extracted-statements-heading"
        className="mt-2 font-display text-xl font-semibold text-canvas"
      >
        STATEMENTS AND OPEN DECISIONS
      </h3>
      <p className="mt-4 break-words text-base leading-relaxed text-canvas">
        <strong>
          {statementCount} {statementCount === 1 ? 'statement' : 'statements'} extracted:
        </strong>{' '}
        {confirmed.length} confirmed, {unclear.length}{' '}
        {unclear.length === 1 ? 'needs' : 'need'} clarification.
        {' '}<strong>
          {missing.length} {missing.length === 1 ? 'decision remains' : 'decisions remain'} open.
        </strong>
      </p>
      <details className="mt-4 border-t border-[rgba(31,61,43,0.14)] pt-4">
        <summary className="cursor-pointer rounded-sm py-2 text-sm font-semibold text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
          View all {reviewCount} review items
        </summary>
        {reviewCount === 0 ? (
          <p className="mt-2 text-base text-canvas/75">
            No statements were extracted from this brief.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {allStatements.map(({ item, status, key }) => (
              <li
                key={`${status}-${key}`}
                className="flex flex-wrap items-start justify-between gap-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words text-base font-semibold leading-relaxed text-canvas">
                    {getStatement(item, status)}
                  </p>
                  {(status === 'Confirmed' || status === 'Unclear') &&
                    item.source_quote && (
                      <p className="mt-2 break-words text-sm leading-relaxed text-canvas/70">
                        <span className="font-semibold">Source quote:</span>{' '}
                        {item.source_quote}
                      </p>
                    )}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
                    status === 'Confirmed'
                      ? 'border-[rgba(31,61,43,0.2)] bg-[#C2D3B7] text-[#1F3D2B]'
                      : status === 'Unclear'
                        ? 'border-[#D7BE8F] bg-[#E9D5AB] text-[#342914]'
                        : 'border-[rgba(31,61,43,0.2)] text-canvas'
                  }`}
                >
                  {status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  )
}

function ConfirmedCard({ item }) {
  return (
    <li className="interactive-card min-w-0 rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-canvas/70">
            {item.category || 'Requirement'}
          </p>
          {item.id && (
            <p className="mt-2 break-all font-mono text-xs text-canvas/70">
              {item.id}
            </p>
          )}
        </div>
        <CertaintyBadge value={item.certainty_factor} />
      </div>
      <p className="micro-label mt-4 text-canvas/70">NORMALIZED REQUIREMENT</p>
      <p className="mt-2 break-words text-base font-semibold leading-relaxed text-canvas">
        {item.normalized_requirement || item.statement || 'Requirement not provided.'}
      </p>
      <p className="mt-2 break-words text-sm leading-relaxed text-canvas/70">
        <span className="font-semibold">Source quote:</span>{' '}
        <span className="rounded-sm bg-[#C2D3B7] px-2 py-2 text-[#1F3D2B]">
          {item.source_quote || item.statement || 'Quote not provided.'}
        </span>
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <span
          title="FR = Feature, NFR = Quality/Constraint"
          aria-label={`Requirement type ${item.req_type || 'not provided'}. FR = Feature, NFR = Quality/Constraint`}
          className="cursor-help rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas"
        >
          Type: {item.req_type || 'Not provided'}
        </span>
        <span className="rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm text-canvas">
          View: {item.view_mode || 'Not provided'}
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-canvas/70">
        {item.view_mode === 'User View'
          ? 'USER VIEW: Plain-English meaning for clients and non-technical readers.'
          : item.view_mode === 'System View'
            ? 'SYSTEM VIEW: Technical framing for planning, implementation, and testing.'
            : 'VIEW: The selected explanation style for this requirement.'}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-canvas/70">
        FR = Functional Requirement. NFR = Non-Functional Requirement, a quality or constraint.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-canvas/75">
        {CERTAINTY_HELP}
      </p>
      <TechnicalDetails item={item} />
    </li>
  )
}

function UnclearCard({ item }) {
  const terms = getFlaggedTerms(item)
  const isQuestion = item.triggered_rules?.includes('QUESTION_NOT_CONFIRMED')
  const whatToClarify = isQuestion
    ? 'Confirm whether this behavior is requested, then state the expected outcome.'
    : item.undecided_decision ||
      item.suggested_rewrite?.replace(/^Suggested - not fact:\s*/i, '') ||
      'Confirm the exact outcome, limits, and acceptance criteria.'

  return (
    <li className="interactive-card min-w-0 rounded-sm border border-[#D7BE8F] bg-[#F5EFE2] p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-canvas/70">
            {item.issue_type || 'Needs clarification'}
          </p>
          {item.id && (
            <p className="mt-2 break-all font-mono text-xs text-canvas/70">
              {item.id}
            </p>
          )}
        </div>
        <CertaintyBadge value={item.certainty_factor} />
      </div>
      <p className="mt-4 break-words text-base font-semibold leading-relaxed text-canvas">
        {item.normalized_requirement || 'Requirement not provided.'}
      </p>
      <p className="mt-4 break-words text-base leading-relaxed text-canvas">
        <span className="text-sm font-semibold text-canvas/70">Source quote:</span>{' '}
        {item.source_quote || 'Quote not provided.'}
      </p>
      <p className="mt-4 text-base leading-relaxed text-canvas">
        <span className="font-semibold">Why it is unclear:</span>{' '}
        {getWhyUnclear(item)}
      </p>
      <p className="mt-2 text-base leading-relaxed text-canvas">
        <span className="font-semibold">What to clarify:</span>{' '}
        {whatToClarify}
      </p>
      {terms.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-canvas">Flagged words</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {terms.map((term) => (
              <li
                key={term}
                className="rounded-full border border-[#D7BE8F] bg-[#E9D5AB] px-4 py-2 text-sm font-semibold text-[#342914]"
              >
                [{term}]
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-4 text-sm leading-relaxed text-canvas/75">
        {CERTAINTY_HELP}
      </p>
      <TechnicalDetails item={item} />
    </li>
  )
}

function MissingCard({ item }) {
  const priority = item.priority || 'P1'
  return (
    <li className="interactive-card min-w-0 rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white">
          {priority} {PRIORITY_LABELS[priority] || 'Important'}
        </span>
        <span className="rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm text-canvas">
          {item.question_group || 'General'}
        </span>
        <span className="rounded-full border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm text-canvas">
          {item.status || '[To be confirmed]'}
        </span>
      </div>
      <p className="micro-label mt-4 text-canvas/70">DECISION TO CONFIRM</p>
      <h4 className="mt-2 break-words font-display text-lg font-semibold text-canvas">
        {item.category || 'OPEN DECISION'}
      </h4>
      <p className="mt-2 text-sm leading-relaxed text-canvas/70">
        This detail was not settled in the request. Confirm it before treating
        it as part of the project scope.
      </p>
      {item.decision_unsettled && (
        <p className="mt-2 break-words text-base leading-relaxed text-canvas/80">
          <span className="font-semibold">DETAIL NEEDED:</span>{' '}
          {item.decision_unsettled}
        </p>
      )}
      <p className="mt-4 break-words text-base leading-relaxed text-canvas">
        <span className="font-semibold">ASK THE CLIENT:</span>{' '}
        {item.client_question || 'Please confirm this decision.'}
      </p>
    </li>
  )
}

function ConfirmedMatrixTab({ data }) {
  const confirmed = Array.isArray(data?.confirmed) ? data.confirmed : []
  const unclear = Array.isArray(data?.unclear) ? data.unclear : []
  const missing = Array.isArray(data?.missing) ? data.missing : []
  const [activeTab, setActiveTab] = useState('confirmed')
  const [activePage, setActivePage] = useState(1)
  const tabRefs = useRef([])
  const counts = {
    confirmed: confirmed.length,
    unclear: unclear.length,
    missing: missing.length,
  }
  const tabItems = {
    confirmed,
    unclear,
    missing,
  }
  const activeItems = tabItems[activeTab]
  const pageCount = Math.max(1, Math.ceil(activeItems.length / 3))
  const page = Math.min(activePage, pageCount)
  const pageStartIndex = (page - 1) * 3
  const visibleItems = activeItems.slice(pageStartIndex, pageStartIndex + 3)
  const rangeStart = activeItems.length > 0 ? pageStartIndex + 1 : 0
  const rangeEnd = Math.min(pageStartIndex + 3, activeItems.length)

  function selectTab(tabId) {
    setActiveTab(tabId)
    setActivePage(1)
  }

  function handleTabKeyDown(event, currentIndex) {
    let nextIndex
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % REQUIREMENT_TABS.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex + REQUIREMENT_TABS.length - 1) % REQUIREMENT_TABS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = REQUIREMENT_TABS.length - 1
    } else {
      return
    }
    event.preventDefault()
    selectTab(REQUIREMENT_TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <div className="min-w-0 space-y-6">
      <ExtractedStatementSummary
        confirmed={confirmed}
        unclear={unclear}
        missing={missing}
      />

      <div
        role="tablist"
        aria-label="Requirement status"
        className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap"
      >
        {REQUIREMENT_TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            id={`requirement-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`requirement-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => selectTab(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={`relative z-10 w-full min-w-0 cursor-pointer rounded-full border px-3 py-2 text-center text-xs font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 sm:w-auto sm:px-4 sm:text-sm ${
              activeTab === tab.id
                ? 'border-accent bg-accent text-white'
                : 'border-[rgba(31,61,43,0.2)] bg-sand text-canvas hover:bg-[#F5EFE2]'
            }`}
          >
            {tab.label} ({counts[tab.id]})
          </button>
        ))}
      </div>

      {REQUIREMENT_TABS.map((tab) => (
        <section
          key={tab.id}
          id={`requirement-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`requirement-tab-${tab.id}`}
          tabIndex={0}
          hidden={activeTab !== tab.id}
          className="min-w-0 space-y-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {tab.id === activeTab &&
            (activeItems.length === 0 ? (
              <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base leading-relaxed text-canvas/75">
                No {tab.id === 'missing' ? 'missing decisions' : tab.id + ' items'} were returned.
              </p>
            ) : (
              <>
                <ul
                  key={`${tab.id}-${page}`}
                  className="matrix-page-enter min-w-0 space-y-4"
                >
                  {visibleItems.map((item, index) =>
                    tab.id === 'confirmed' ? (
                      <ConfirmedCard
                        key={item.id || `confirmed-${pageStartIndex + index}`}
                        item={item}
                      />
                    ) : tab.id === 'unclear' ? (
                      <UnclearCard
                        key={item.id || `unclear-${pageStartIndex + index}`}
                        item={item}
                      />
                    ) : (
                      <MissingCard
                        key={item.id || `missing-${pageStartIndex + index}`}
                        item={item}
                      />
                    ),
                  )}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p aria-live="polite" className="text-sm text-canvas/75">
                    Showing {rangeStart}-{rangeEnd} of {activeItems.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setActivePage(page - 1)}
                      className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page === pageCount}
                      onClick={() => setActivePage(page + 1)}
                      className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            ))}
        </section>
      ))}
    </div>
  )
}

export default ConfirmedMatrixTab
