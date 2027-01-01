import { useEffect, useRef, useState } from 'react'

const MAKE_BUY_FACTORS = [
  {
    id: 'strategic',
    title: 'Strategic Value',
    question: 'Is this component critical to our core competency?',
    makeWhenYes: true,
    yesPath: 'Core competency favors in-house',
    noPath: 'Not core competency',
  },
  {
    id: 'cost',
    title: 'Cost Analysis',
    question: 'Is building in-house more economical over the short and long term?',
    makeWhenYes: true,
    yesPath: 'In-house is more economical',
    noPath: 'Buying is more economical',
  },
  {
    id: 'schedule',
    title: 'Schedule Impact',
    question: 'Can the team build it in-house within the required schedule?',
    makeWhenYes: true,
    yesPath: 'In-house can meet the schedule',
    noPath: 'Buying better fits the schedule',
  },
  {
    id: 'expertise',
    title: 'Expertise and Skills',
    question: 'Does the team have the required expertise in-house?',
    makeWhenYes: true,
    yesPath: 'Required expertise is available in-house',
    noPath: 'Buying reduces the skills gap',
  },
  {
    id: 'capacity',
    title: 'Capacity',
    question: 'Is enough manpower and capacity available internally?',
    makeWhenYes: true,
    yesPath: 'Internal capacity is available',
    noPath: 'Buying reduces the capacity risk',
  },
  {
    id: 'quality',
    title: 'Quality and Security',
    question: 'Can the in-house option meet quality, reliability, and security needs?',
    makeWhenYes: true,
    yesPath: 'In-house can meet quality and security needs',
    noPath: 'Third-party option better meets quality or security needs',
  },
  {
    id: 'vendor',
    title: 'Vendor Reliability and Confidentiality',
    question: 'Is the vendor trustworthy with acceptable IP and data risk?',
    makeWhenYes: false,
    yesPath: 'Vendor meets trust and confidentiality needs',
    noPath: 'Vendor risk favors in-house',
  },
]

const FUNCTION_POINT_TYPES = [
  { id: 'EI', label: 'External Inputs (EI)', weights: { Low: 3, Average: 4, High: 6 } },
  { id: 'EO', label: 'External Outputs (EO)', weights: { Low: 4, Average: 5, High: 7 } },
  { id: 'EQ', label: 'External Inquiries (EQ)', weights: { Low: 3, Average: 4, High: 6 } },
  { id: 'ILF', label: 'Internal Logical Files (ILF)', weights: { Low: 7, Average: 10, High: 15 } },
  { id: 'EIF', label: 'External Interface Files (EIF)', weights: { Low: 5, Average: 7, High: 10 } },
]

const COMPLEXITY_LEVELS = ['Low', 'Average', 'High']
const HELPER_TABS = [
  { id: 'make-buy', label: 'Make-or-Buy' },
  { id: 'function-point', label: 'Function Point' },
]

const GENERAL_SYSTEM_CHARACTERISTICS = [
  'Data communications',
  'Distributed data processing',
  'Performance',
  'Heavily used configuration',
  'Transaction rate',
  'Online data entry',
  'End-user efficiency',
  'Online update',
  'Complex processing',
  'Reusability',
  'Installation ease',
  'Operational ease',
  'Multiple sites',
  'Facilitate change',
]

const DATA_ENTITY_TERMS = [
  'user',
  'client',
  'customer',
  'account',
  'profile',
  'product',
  'inventory',
  'order',
  'booking',
  'appointment',
  'invoice',
  'payment',
  'menu',
  'request',
  'project',
  'report',
  'file',
  'document',
  'message',
  'task',
  'event',
  'subscription',
  'shipment',
]

const INTEGRATION_TERMS = [
  'external api',
  'api integration',
  'third-party',
  'third party',
  'payment gateway',
  'payment provider',
  'shipping provider',
  'external service',
  'vendor integration',
  'crm',
]

function createAnswers() {
  return Object.fromEntries(MAKE_BUY_FACTORS.map(({ id }) => [id, null]))
}

function createEvaluation() {
  return { answers: createAnswers(), step: 0, completed: false, override: '' }
}

function createManualCounts() {
  return Object.fromEntries(
    FUNCTION_POINT_TYPES.flatMap(({ id }) =>
      COMPLEXITY_LEVELS.map((level) => [`${id}-${level}`, 0]),
    ),
  )
}

function createHelperState(data, resetKey) {
  const makeVsBuy = Array.isArray(data.expert_helpers?.make_vs_buy)
    ? data.expert_helpers.make_vs_buy
    : []
  return {
    data,
    resetKey,
    evaluations: makeVsBuy.map(createEvaluation),
    manualCounts: createManualCounts(),
    gscScores: GENERAL_SYSTEM_CHARACTERISTICS.map(() => 0),
    manualMode: false,
    manualStep: 0,
    gscStep: 0,
  }
}

function getConfirmedText(item) {
  return `${item.statement || ''} ${item.source_quote || ''}`.trim().toLowerCase()
}

function inferTransactionType(item) {
  const text = getConfirmedText(item)
  if (/\b(search|find|filter|look up|lookup|browse|check|query)\b/.test(text)) {
    return 'EQ'
  }
  if (/\b(display|show|view|report|export|download|notify|generate|send|print)\b/.test(text)) {
    return 'EO'
  }
  return 'EI'
}

function estimateAutomaticCounts(confirmed) {
  const counts = { EI: 0, EO: 0, EQ: 0, ILF: 0, EIF: 0 }
  const entities = new Set()
  const integrations = new Set()

  for (const item of confirmed) {
    if (
      item.req_type === 'NFR' ||
      ['Constraint', 'Date', 'Responsibility'].includes(item.category)
    ) {
      continue
    }

    const text = getConfirmedText(item)
    counts[inferTransactionType(item)] += 1
    for (const term of DATA_ENTITY_TERMS) {
      if (new RegExp(`\\b${term}s?\\b`, 'i').test(text)) {
        entities.add(term)
      }
    }
    for (const term of INTEGRATION_TERMS) {
      if (text.includes(term)) {
        integrations.add(term)
      }
    }
  }

  counts.ILF = entities.size
  counts.EIF = integrations.size
  return counts
}

function expandCountsByAverage(estimatedCounts) {
  return Object.fromEntries(
    FUNCTION_POINT_TYPES.flatMap(({ id }) =>
      COMPLEXITY_LEVELS.map((level) => [
        `${id}-${level}`,
        level === 'Average' ? estimatedCounts[id] : 0,
      ]),
    ),
  )
}

function countAtLevel(counts, typeId, level) {
  return Number(counts[`${typeId}-${level}`]) || 0
}

function calculateFunctionPoints(counts, scores) {
  const ufp = FUNCTION_POINT_TYPES.reduce(
    (total, { id, weights }) =>
      total +
      COMPLEXITY_LEVELS.reduce(
        (subtotal, level) =>
          subtotal + countAtLevel(counts, id, level) * weights[level],
        0,
      ),
    0,
  )
  const sumFi = scores.reduce((total, score) => total + score, 0)
  const caf = 0.65 + 0.01 * sumFi
  return { ufp, sumFi, caf, fp: ufp * caf }
}

function getMakeBuyResult(evaluation) {
  const answers = evaluation.answers
  const votes = MAKE_BUY_FACTORS.map((factor) => {
    const yes = answers[factor.id] === 'Yes'
    return yes === factor.makeWhenYes ? 'Make' : 'Buy'
  })
  const makeCount = votes.filter((vote) => vote === 'Make').length
  const buyCount = votes.length - makeCount
  const recommendation = makeCount > buyCount ? 'Make' : 'Buy'
  const finalDecision = evaluation.override || recommendation
  const path = MAKE_BUY_FACTORS.map((factor) =>
    answers[factor.id] === 'Yes' ? factor.yesPath : factor.noPath,
  )
  path.push(
    evaluation.override
      ? `Recommendation: ${recommendation}; manual override: ${finalDecision}`
      : `Decision: ${finalDecision}`,
  )

  return { makeCount, buyCount, recommendation, finalDecision, path }
}

function formatDecision(decision) {
  return decision === 'Make' ? 'MAKE (In-House)' : 'BUY (Third-Party)'
}

function getComponentName(item, index) {
  return item?.item || item?.requirement || `Component ${index + 1}`
}

function HelpersTab({ data, resetKey }) {
  const [helperState, setHelperState] = useState(() =>
    createHelperState(data, resetKey),
  )
  const [selectedComponentIndex, setSelectedComponentIndex] = useState(0)
  const [activeTab, setActiveTab] = useState('make-buy')
  const [copyState, setCopyState] = useState({ area: '', message: '' })
  const copyTimeout = useRef(null)
  const tabRefs = useRef([])
  const current =
    helperState.data === data && helperState.resetKey === resetKey
      ? helperState
      : createHelperState(data, resetKey)
  const helpers = data.expert_helpers || {}
  const makeVsBuy = Array.isArray(helpers.make_vs_buy) ? helpers.make_vs_buy : []
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []
  const roughFp = helpers.rough_fp || {}
  const selectedIndex = Math.min(
    selectedComponentIndex,
    Math.max(0, makeVsBuy.length - 1),
  )
  const selectedItem = makeVsBuy[selectedIndex]
  const componentName = getComponentName(selectedItem, selectedIndex)
  const evaluation = current.evaluations[selectedIndex] || createEvaluation()
  const selectedFactor = MAKE_BUY_FACTORS[evaluation.step]
  const answersComplete = MAKE_BUY_FACTORS.every(
    ({ id }) => evaluation.answers[id] === 'Yes' || evaluation.answers[id] === 'No',
  )
  const makeBuyResult = answersComplete ? getMakeBuyResult(evaluation) : null
  const estimatedCounts = estimateAutomaticCounts(confirmed)
  const automaticCounts = expandCountsByAverage(estimatedCounts)
  const automaticScores = GENERAL_SYSTEM_CHARACTERISTICS.map(() => 0)
  const automaticResult = calculateFunctionPoints(automaticCounts, automaticScores)
  const manualResult = calculateFunctionPoints(current.manualCounts, current.gscScores)

  useEffect(
    () => () => {
      window.clearTimeout(copyTimeout.current)
    },
    [],
  )

  function updateState(nextState) {
    setHelperState({ ...nextState, data, resetKey })
  }

  function updateEvaluation(index, update) {
    const evaluations = [...current.evaluations]
    evaluations[index] = {
      ...(evaluations[index] || createEvaluation()),
      ...update,
    }
    updateState({ ...current, evaluations })
  }

  function updateAnswer(factorId, answer) {
    updateEvaluation(selectedIndex, {
      answers: { ...evaluation.answers, [factorId]: answer },
      completed: false,
    })
  }

  function moveMakeBuyStep(direction) {
    if (evaluation.step === MAKE_BUY_FACTORS.length - 1 && direction > 0) {
      updateEvaluation(selectedIndex, { completed: true })
      return
    }
    updateEvaluation(selectedIndex, {
      step: Math.max(
        0,
        Math.min(MAKE_BUY_FACTORS.length - 1, evaluation.step + direction),
      ),
      completed: false,
    })
  }

  function moveManualStep(direction) {
    if (current.manualStep === 1) {
      const nextGscStep = current.gscStep + direction
      if (nextGscStep < 0) {
        updateState({ ...current, manualStep: 0, gscStep: 0 })
      } else if (nextGscStep >= GENERAL_SYSTEM_CHARACTERISTICS.length) {
        updateState({
          ...current,
          manualStep: 2,
          gscStep: 0,
        })
      } else {
        updateState({ ...current, gscStep: nextGscStep })
      }
      return
    }

    updateState({
      ...current,
      manualStep: Math.max(0, Math.min(2, current.manualStep + direction)),
      gscStep: 0,
    })
  }

  function updateManualCount(key, value) {
    const count = Math.max(0, Math.floor(Number(value) || 0))
    updateState({
      ...current,
      manualCounts: { ...current.manualCounts, [key]: count },
    })
  }

  function updateGscScore(index, value) {
    const gscScores = [...current.gscScores]
    gscScores[index] = Number(value)
    updateState({ ...current, gscScores })
  }

  function copyMakeBuySummary() {
    if (!selectedItem || !makeBuyResult) {
      return ''
    }
    return [
      selectedItem.item,
      `Recommendation: ${formatDecision(makeBuyResult.recommendation)}`,
      `Final decision: ${formatDecision(makeBuyResult.finalDecision)}${evaluation.override ? ' (manual override)' : ''}`,
      `Factor breakdown: ${makeBuyResult.makeCount} Make vs ${makeBuyResult.buyCount} Buy`,
      `Decision-tree path: ${makeBuyResult.path.join(' -> ')}`,
      ...MAKE_BUY_FACTORS.map(
        ({ id, title, question }) =>
          `${title}: ${question} Answer: ${evaluation.answers[id]}`,
      ),
      selectedItem.reason || '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  function createFpText(result, counts, scores) {
    return [
      'Function Point calculation',
      ...FUNCTION_POINT_TYPES.map(({ id, label, weights }) => {
        const breakdown = COMPLEXITY_LEVELS.map((level) => {
          const count = countAtLevel(counts, id, level)
          return `${level}: ${count} × ${weights[level]} = ${count * weights[level]}`
        })
        return `${label}: ${breakdown.join('; ')}`
      }),
      `UFP = ${result.ufp}`,
      `sum(fi) = ${result.sumFi}`,
      `CAF = 0.65 + 0.01 * sum(fi) = ${result.caf.toFixed(2)}`,
      `FP = UFP * CAF = ${result.fp.toFixed(2)}`,
      '',
      'General System Characteristics',
      ...GENERAL_SYSTEM_CHARACTERISTICS.map(
        (name, index) => `${name}: ${scores[index]}`,
      ),
    ].join('\n')
  }

  async function copyText(area, text) {
    window.clearTimeout(copyTimeout.current)
    if (!navigator.clipboard?.writeText) {
      setCopyState({
        area,
        message: 'Clipboard access is unavailable in this browser.',
      })
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyState({ area, message: 'Copied!' })
      copyTimeout.current = window.setTimeout(() => {
        setCopyState((currentCopy) =>
          currentCopy.area === area ? { area: '', message: '' } : currentCopy,
        )
      }, 2000)
    } catch {
      setCopyState({
        area,
        message: 'Could not access the clipboard. Copy the summary manually.',
      })
    }
  }

  function handleTabKeyDown(event, currentIndex) {
    let nextIndex
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % HELPER_TABS.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex + HELPER_TABS.length - 1) % HELPER_TABS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = HELPER_TABS.length - 1
    } else {
      return
    }
    event.preventDefault()
    setActiveTab(HELPER_TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  const autoText = createFpText(automaticResult, automaticCounts, automaticScores)

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="expert-helpers-heading"
        className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
      >
        <h3
          id="expert-helpers-heading"
          className="font-display text-lg font-semibold text-canvas"
        >
          EXPERT HELPERS
        </h3>
        <p className="mt-2 text-base font-semibold text-canvas">
          Suggested SDLC model: {helpers.sdlc_suggestion?.model || 'Not provided'}
        </p>
        <p className="mt-2 text-base leading-relaxed text-canvas/80">
          {helpers.sdlc_suggestion?.reason || 'No rationale provided.'}
        </p>
      </section>

      <div
        role="tablist"
        aria-label="Expert helper sections"
        className="grid grid-cols-2 gap-1 border-b border-[rgba(31,61,43,0.14)] sm:flex sm:flex-wrap sm:gap-0"
      >
        {HELPER_TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            id={`helper-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`helper-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={`relative z-10 w-full min-w-0 cursor-pointer border-b-2 px-2 py-3 text-center text-xs font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] sm:w-auto sm:px-4 sm:py-4 sm:text-sm ${
              activeTab === tab.id
                ? 'border-accent text-canvas'
                : 'border-transparent text-canvas/70 hover:text-canvas'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section
        id="helper-panel-make-buy"
        role="tabpanel"
        aria-labelledby="helper-tab-make-buy"
        tabIndex={0}
        hidden={activeTab !== 'make-buy'}
        className="space-y-4 pt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h4 className="font-display text-xl font-semibold text-canvas">
            MAKE-OR-BUY
          </h4>
          {makeVsBuy.length > 1 && (
            <label className="flex items-center gap-2 text-sm font-medium text-canvas">
              Select component
              <select
                value={selectedIndex}
                onChange={(event) => {
                  setSelectedComponentIndex(Number(event.target.value))
                }}
                className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-4 py-2 text-sm text-canvas"
              >
                {makeVsBuy.map((item, index) => (
                  <option key={item.req_id || index} value={index}>
                    {getComponentName(item, index)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {makeVsBuy.length === 0 ? (
          <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base text-canvas/75">
            No component recommendations were returned.
          </p>
        ) : (
          <>
            <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base leading-relaxed text-canvas">
              <span className="micro-label text-canvas/70">
                COMPONENT UNDER REVIEW
              </span>
              <span className="mt-2 block font-display text-lg font-semibold">
                {componentName}
              </span>
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-canvas">
                FACTOR {evaluation.step + 1} OF {MAKE_BUY_FACTORS.length}
              </p>
              <div
                role="progressbar"
                aria-label="Make-or-Buy evaluation progress"
                aria-valuemin={1}
                aria-valuemax={MAKE_BUY_FACTORS.length}
                aria-valuenow={evaluation.step + 1}
                className="h-2 w-full overflow-hidden rounded-full bg-[rgba(31,61,43,0.14)] sm:w-2/3"
              >
                <span
                  className="block h-full rounded-full bg-accent transition-[width] duration-200"
                  style={{
                    width: `${((evaluation.step + 1) / MAKE_BUY_FACTORS.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <article
              key={`${selectedIndex}-${selectedFactor.id}`}
              className="analysis-result-card interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-6"
            >
              <p className="micro-label text-canvas/70">
                COMPONENT: {componentName}
              </p>
              <p className="micro-label text-canvas/70">
                {selectedFactor.title}
              </p>
              <h5 className="mt-4 font-display text-xl font-semibold text-canvas">
                {selectedFactor.question}
              </h5>
              <p className="mt-2 text-base leading-relaxed text-canvas/75">
                Choose Yes or No based on the information available.
              </p>
              <div className="mt-6 flex flex-wrap gap-4">
                {['Yes', 'No'].map((answer) => (
                  <button
                    key={answer}
                    type="button"
                    aria-pressed={evaluation.answers[selectedFactor.id] === answer}
                    onClick={() => updateAnswer(selectedFactor.id, answer)}
                    className={`cursor-pointer rounded-sm border px-6 py-4 text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
                      evaluation.answers[selectedFactor.id] === answer
                        ? 'border-accent bg-accent text-white'
                        : 'border-[rgba(31,61,43,0.2)] bg-sand text-canvas hover:bg-[#F5EFE2]'
                    }`}
                  >
                    {answer}
                  </button>
                ))}
              </div>
            </article>

            <div className="flex flex-wrap justify-between gap-4">
              <button
                type="button"
                disabled={evaluation.step === 0}
                onClick={() => moveMakeBuyStep(-1)}
                className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={evaluation.answers[selectedFactor.id] === null}
                onClick={() => moveMakeBuyStep(1)}
                className="cursor-pointer rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {evaluation.step === MAKE_BUY_FACTORS.length - 1
                  ? 'Show recommendation'
                  : 'Next'}
              </button>
            </div>

            {evaluation.completed && makeBuyResult && (
              <section className="interactive-card space-y-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h5 className="font-display text-xl font-semibold text-canvas">
                    RECOMMENDATION: {formatDecision(makeBuyResult.recommendation)}
                  </h5>
                  <button
                    type="button"
                    onClick={() => copyText('make-buy', copyMakeBuySummary())}
                    className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  >
                    Copy decision summary
                  </button>
                </div>
                <p className="text-base font-semibold text-canvas">
                  Component: {componentName}
                </p>
                {copyState.area === 'make-buy' && copyState.message && (
                  <p role="status" aria-live="polite" className="text-base text-canvas/80">
                    {copyState.message}
                  </p>
                )}
                <p className="text-base font-semibold text-canvas">
                  Final decision: {formatDecision(makeBuyResult.finalDecision)}
                  {evaluation.override ? ' (manual override)' : ''}
                </p>
                <p className="text-sm text-canvas/75">
                  Factor votes: {makeBuyResult.makeCount} Make vs {makeBuyResult.buyCount} Buy
                </p>
                <p className="break-words text-base leading-relaxed text-canvas/80">
                  <span className="font-semibold">Decision-tree path:</span>{' '}
                  {makeBuyResult.path.join(' → ')}
                </p>
                <details className="border-t border-[rgba(31,61,43,0.14)] pt-4">
                  <summary className="cursor-pointer rounded-sm py-2 text-sm font-semibold text-canvas">
                    Change decision manually
                  </summary>
                  <label className="mt-4 block space-y-2 text-sm font-medium text-canvas">
                    Executive override
                    <select
                      value={evaluation.override}
                      onChange={(event) =>
                        updateEvaluation(selectedIndex, {
                          override: event.target.value,
                        })
                      }
                      className="w-full cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-4 py-2 text-base text-canvas"
                    >
                      <option value="">Use recommendation</option>
                      <option value="Make">Override to MAKE (In-House)</option>
                      <option value="Buy">Override to BUY (Third-Party)</option>
                    </select>
                  </label>
                </details>
              </section>
            )}
          </>
        )}
      </section>

      <section
        id="helper-panel-function-point"
        role="tabpanel"
        aria-labelledby="helper-tab-function-point"
        tabIndex={0}
        hidden={activeTab !== 'function-point'}
        className="space-y-4 pt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="font-display text-lg font-semibold text-canvas">
              Function Point Estimate
            </h4>
            <p className="mt-2 text-base leading-relaxed text-canvas/75">
              Function Points provide a consistent software size for comparing
              effort and cost estimates.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={current.manualMode}
            onClick={() =>
              updateState({
                ...current,
                manualMode: !current.manualMode,
                manualStep: 0,
                gscStep: 0,
              })
            }
            className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            {current.manualMode ? 'Use automatic estimate' : 'Customize manually'}
          </button>
        </div>

        {!current.manualMode ? (
          <div className="space-y-4">
            <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base leading-relaxed text-canvas/80">
              Quick estimate from confirmed functional statements. It assumes
              Average complexity and sum(fi) of 0 until those details are
              reviewed. Validate these counts before using them for planning.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {FUNCTION_POINT_TYPES.map(({ id, label }) => (
                <div
                  key={id}
                  className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                >
                  <p className="text-sm font-semibold text-canvas">{label}</p>
                  <p className="mt-2 font-display text-2xl font-semibold text-canvas">
                    {estimatedCounts[id]}
                  </p>
                  <p className="text-sm text-canvas/70">estimated count</p>
                </div>
              ))}
            </div>
            <div className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h5 className="font-display text-lg font-semibold text-canvas">
                  AUTOMATIC FP SUMMARY
                </h5>
                <button
                  type="button"
                  onClick={() => copyText('auto-fp', autoText)}
                  className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                >
                  Copy estimate
                </button>
              </div>
              {copyState.area === 'auto-fp' && copyState.message && (
                <p role="status" aria-live="polite" className="mt-4 text-base text-canvas/80">
                  {copyState.message}
                </p>
              )}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <p className="text-base text-canvas">
                  UFP: <strong>{automaticResult.ufp}</strong>
                </p>
                <p className="text-base text-canvas">
                  sum(fi): <strong>{automaticResult.sumFi}</strong>
                </p>
                <p className="text-base text-canvas">
                  CAF: <strong>{automaticResult.caf.toFixed(2)}</strong>
                </p>
                <p className="text-base font-semibold text-canvas">
                  Final FP: <strong>{automaticResult.fp.toFixed(2)}</strong>
                </p>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-canvas/75">
                Final FP = UFP × CAF. Counts use Average weights and CAF 0.65
                until the manual factors are reviewed.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-canvas">
                STEP {current.manualStep + 1} OF 3
              </p>
              <div
                role="progressbar"
                aria-label="Manual Function Point steps"
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={current.manualStep + 1}
                className="h-2 w-full overflow-hidden rounded-full bg-[rgba(31,61,43,0.14)] sm:w-2/3"
              >
                <span
                  className="block h-full rounded-full bg-accent transition-[width] duration-200"
                  style={{ width: `${((current.manualStep + 1) / 3) * 100}%` }}
                />
              </div>
            </div>

            {current.manualStep === 0 && (
              <section
                aria-labelledby="fp-counts-heading"
                className="analysis-result-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
              >
                <h5
                  id="fp-counts-heading"
                  className="font-display text-base font-semibold text-canvas"
                >
                  Step 1: Complexity counts
                </h5>
                <div className="mt-4">
                  <table className="hidden w-full table-fixed border-collapse text-left text-sm sm:table">
                    <thead>
                      <tr className="border-b border-[rgba(31,61,43,0.14)]">
                        <th scope="col" className="w-[40%] py-2 font-semibold">
                          Function type
                        </th>
                        {COMPLEXITY_LEVELS.map((level) => (
                          <th
                            key={level}
                            scope="col"
                            className="px-2 py-2 text-center font-semibold"
                          >
                            {level}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {FUNCTION_POINT_TYPES.map(({ id, label, weights }) => (
                        <tr
                          key={id}
                          className="border-b border-[rgba(31,61,43,0.14)] last:border-b-0"
                        >
                          <th
                            scope="row"
                            className="break-words py-2 pr-2 text-left font-medium"
                          >
                            {label}
                          </th>
                          {COMPLEXITY_LEVELS.map((level) => (
                            <td key={level} className="px-2 py-2">
                              <label className="block">
                                <span className="sr-only">
                                  {label}, {level} weight {weights[level]} count
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  inputMode="numeric"
                                  aria-label={`${label}, ${level} count, weight ${weights[level]}`}
                                  value={countAtLevel(
                                    current.manualCounts,
                                    id,
                                    level,
                                  )}
                                  onChange={(event) =>
                                    updateManualCount(
                                      `${id}-${level}`,
                                      event.target.value,
                                    )
                                  }
                                  className="w-full min-w-0 rounded-sm border border-[rgba(31,61,43,0.2)] bg-sand px-2 py-2 text-center text-base text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                                />
                              </label>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="space-y-3 sm:hidden">
                    {FUNCTION_POINT_TYPES.map(({ id, label, weights }) => (
                      <fieldset
                        key={id}
                        className="min-w-0 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-3"
                      >
                        <legend className="px-1 text-sm font-semibold text-canvas">
                          {label}
                        </legend>
                        <div className="grid grid-cols-3 gap-2">
                          {COMPLEXITY_LEVELS.map((level) => (
                            <label key={level} className="min-w-0">
                              <span className="mb-1 block text-xs font-medium text-canvas/75">
                                {level} ({weights[level]})
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                aria-label={`${label}, ${level} count, weight ${weights[level]}`}
                                value={countAtLevel(
                                  current.manualCounts,
                                  id,
                                  level,
                                )}
                                onChange={(event) =>
                                  updateManualCount(
                                    `${id}-${level}`,
                                    event.target.value,
                                  )
                                }
                                className="w-full min-w-0 rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-1 py-2 text-center text-sm text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                              />
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-canvas/75">
                    Weights per Low / Average / High: EI 3 / 4 / 6, EO 4 / 5 /
                    7, EQ 3 / 4 / 6, ILF 7 / 10 / 15, EIF 5 / 7 / 10.
                  </p>
                </div>
              </section>
            )}

            {current.manualStep === 1 && (
              <section
                aria-labelledby="gsc-heading"
                className="analysis-result-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
              >
                <h5
                  id="gsc-heading"
                  className="font-display text-xl font-semibold text-canvas"
                >
                  GENERAL SYSTEM CHARACTERISTICS
                </h5>
                <p className="mt-2 text-sm leading-relaxed text-canvas/75">
                  Score one factor at a time from 0 (no influence) to 5 (very
                  strong influence).
                </p>
                <p className="micro-label mt-4 text-canvas/70">
                  FACTOR {current.gscStep + 1} OF{' '}
                  {GENERAL_SYSTEM_CHARACTERISTICS.length}
                </p>
                <label className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
                  <span className="font-display text-lg font-semibold text-canvas">
                    {GENERAL_SYSTEM_CHARACTERISTICS[current.gscStep]}
                  </span>
                  <select
                    value={current.gscScores[current.gscStep]}
                    onChange={(event) =>
                      updateGscScore(current.gscStep, event.target.value)
                    }
                    aria-label={`${GENERAL_SYSTEM_CHARACTERISTICS[current.gscStep]} score`}
                    className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-4 py-2 text-base text-canvas"
                  >
                    {[0, 1, 2, 3, 4, 5].map((score) => (
                      <option key={score} value={score}>
                        {score}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 text-sm leading-relaxed text-canvas/75">
                  Current total: {current.gscScores.reduce((sum, score) => sum + score, 0)} of{' '}
                  {GENERAL_SYSTEM_CHARACTERISTICS.length * 5}
                </p>
              </section>
            )}

            {current.manualStep === 2 && (
              <section
                aria-labelledby="fp-results-heading"
                className="analysis-result-card interactive-card space-y-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h5
                    id="fp-results-heading"
                    className="font-display text-lg font-semibold text-canvas"
                  >
                    FINAL FUNCTION POINT RESULT
                  </h5>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'manual-fp',
                        createFpText(
                          manualResult,
                          current.manualCounts,
                          current.gscScores,
                        ),
                      )
                    }
                    className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  >
                    Copy FP results
                  </button>
                </div>
                {copyState.area === 'manual-fp' && copyState.message && (
                  <p role="status" aria-live="polite" className="text-base text-canvas/80">
                    {copyState.message}
                  </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <p className="text-base text-canvas">
                    UFP: <strong>{manualResult.ufp}</strong>
                  </p>
                  <p className="text-base text-canvas">
                    sum(fi): <strong>{manualResult.sumFi}</strong>
                  </p>
                  <p className="text-base text-canvas">
                    CAF = 0.65 + 0.01 * sum(fi):{' '}
                    <strong>{manualResult.caf.toFixed(2)}</strong>
                  </p>
                  <p className="text-base font-semibold text-canvas">
                    FP = UFP * CAF: <strong>{manualResult.fp.toFixed(2)}</strong>
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-canvas/75">
                  UFP sums each count times its complexity weight. CAF adjusts
                  for the 14 system characteristics.
                </p>
              </section>
            )}

            <div className="flex flex-wrap justify-between gap-4">
              <button
                type="button"
                disabled={current.manualStep === 0 && current.gscStep === 0}
                onClick={() => moveManualStep(-1)}
                className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {current.manualStep === 1 && current.gscStep > 0
                  ? 'Previous factor'
                  : 'Previous'}
              </button>
              {current.manualStep < 2 && (
                <button
                  type="button"
                  onClick={() => moveManualStep(1)}
                  className="cursor-pointer rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                >
                  {current.manualStep === 1 &&
                  current.gscStep === GENERAL_SYSTEM_CHARACTERISTICS.length - 1
                    ? 'View results'
                    : current.manualStep === 1
                      ? 'Next factor'
                      : 'Next'}
                </button>
              )}
            </div>
          </div>
        )}
        {(roughFp.complexity ||
          (roughFp.ufp_estimate !== undefined &&
            roughFp.ufp_estimate !== null) ||
          roughFp.note ||
          (Array.isArray(roughFp.starter_stack) &&
            roughFp.starter_stack.length > 0)) && (
          <details className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
            <summary className="cursor-pointer text-sm font-semibold text-canvas">
              ADDITIONAL MODEL SUGGESTION
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-canvas/75">
              This separate suggestion is not the calculated Function Point
              result above. Complexity: {roughFp.complexity || 'Not provided'}
              {roughFp.ufp_estimate !== undefined &&
                roughFp.ufp_estimate !== null &&
                `; UFP estimate: ${roughFp.ufp_estimate}`}
              {roughFp.note ? `; ${roughFp.note}` : ''}
            </p>
            {Array.isArray(roughFp.starter_stack) &&
              roughFp.starter_stack.length > 0 && (
                <p className="mt-2 text-sm leading-relaxed text-canvas/75">
                  Starter tools: {roughFp.starter_stack.join(', ')}
                </p>
              )}
          </details>
        )}
      </section>
    </div>
  )
}

export default HelpersTab
