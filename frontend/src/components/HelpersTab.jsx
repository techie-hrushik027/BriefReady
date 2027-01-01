import { useEffect, useRef, useState } from 'react'

const MAKE_BUY_FACTORS = [
  {
    id: 'strategic',
    title: 'Strategic Value',
    question: 'Is this component critical to our core competency?',
  },
  {
    id: 'cost',
    title: 'Cost Analysis',
    question: 'Which option is more economical over the short and long term?',
  },
  {
    id: 'schedule',
    title: 'Schedule Impact',
    question: 'Can it be built in-house on time, or is buying faster?',
  },
  {
    id: 'expertise',
    title: 'Expertise and Skills',
    question: 'Does the team have the required skills in-house?',
  },
  {
    id: 'capacity',
    title: 'Capacity',
    question: 'Are enough people and resources available internally?',
  },
  {
    id: 'quality',
    title: 'Quality and Security',
    question: 'Which option better meets quality, reliability, and security needs?',
  },
  {
    id: 'vendor',
    title: 'Vendor Reliability and Confidentiality',
    question: 'Is a potential vendor trustworthy with acceptable IP and data risk?',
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

function createNeutralAnswers() {
  return Object.fromEntries(MAKE_BUY_FACTORS.map(({ id }) => [id, 'Neutral']))
}

function createHelperState(data, resetKey) {
  const makeVsBuy = Array.isArray(data.expert_helpers?.make_vs_buy)
    ? data.expert_helpers.make_vs_buy
    : []
  return {
    data,
    resetKey,
    evaluations: makeVsBuy.map(() => ({
      answers: createNeutralAnswers(),
      override: null,
    })),
    counts: Object.fromEntries(
      FUNCTION_POINT_TYPES.flatMap(({ id }) =>
        COMPLEXITY_LEVELS.map((level) => [`${id}-${level}`, 0]),
      ),
    ),
    scores: GENERAL_SYSTEM_CHARACTERISTICS.map(() => 0),
  }
}

function summarizeMakeBuy(item, evaluation = {}) {
  const answers = evaluation.answers || createNeutralAnswers()
  const makeCount = Object.values(answers).filter((answer) => answer === 'Make').length
  const buyCount = Object.values(answers).filter((answer) => answer === 'Buy').length
  const neutralCount = Object.values(answers).filter(
    (answer) => answer === 'Neutral',
  ).length
  const tieBreak = item.recommendation === 'Make' ? 'Make' : 'Buy'
  const recommendation =
    makeCount > buyCount
      ? 'Make'
      : buyCount > makeCount
        ? 'Buy'
        : tieBreak
  const finalDecision = evaluation.override || recommendation
  const strategicPath =
    answers.strategic === 'Make'
      ? 'Core competency favors in-house'
      : answers.strategic === 'Buy'
        ? 'Not core competency'
        : 'Core competency fit unresolved'
  const supportingFactors = MAKE_BUY_FACTORS.filter(
    ({ id }) =>
      id !== 'strategic' && id !== 'vendor' && answers[id] === recommendation,
  ).map(({ title }) => title)
  const supportingPath = supportingFactors.length
    ? `Factors favor ${recommendation.toLowerCase()}: ${supportingFactors.join(', ')}`
    : 'No non-strategic factor currently favors the recommendation'
  const vendorPath =
    answers.vendor === 'Buy'
      ? 'Vendor meets trust and confidentiality needs'
      : answers.vendor === 'Make'
        ? 'Vendor trust or confidentiality risk favors in-house'
        : 'Vendor trust and confidentiality need review'
  const path = [
    strategicPath,
    supportingPath,
    vendorPath,
    evaluation.override
      ? `Recommendation: ${recommendation}; manual override: ${finalDecision}`
      : `Decision: ${finalDecision}`,
  ].join(' → ')

  return {
    makeCount,
    buyCount,
    neutralCount,
    recommendation,
    finalDecision,
    isOverridden: Boolean(evaluation.override),
    path,
  }
}

function countForLevel(counts, typeId, level) {
  return Number(counts[`${typeId}-${level}`]) || 0
}

function calculateFunctionPoints(counts, scores) {
  const ufp = FUNCTION_POINT_TYPES.reduce(
    (total, { id, weights }) =>
      total +
      COMPLEXITY_LEVELS.reduce(
        (subtotal, level) =>
          subtotal + countForLevel(counts, id, level) * weights[level],
        0,
      ),
    0,
  )
  const totalGsc = scores.reduce((total, score) => total + score, 0)
  const caf = 0.65 + 0.01 * totalGsc
  return { ufp, totalGsc, caf, fp: ufp * caf }
}

function HelpersTab({ data, resetKey }) {
  const [helperState, setHelperState] = useState(() =>
    createHelperState(data, resetKey),
  )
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
  const roughFp = helpers.rough_fp || {}
  const functionPoints = calculateFunctionPoints(current.counts, current.scores)

  useEffect(
    () => () => {
      window.clearTimeout(copyTimeout.current)
    },
    [],
  )

  function updateState(nextState) {
    setHelperState({ ...nextState, data, resetKey })
  }

  function updateFactorAnswer(index, factorId, answer) {
    const evaluations = [...current.evaluations]
    const evaluation = evaluations[index] || {
      answers: createNeutralAnswers(),
      override: null,
    }
    evaluations[index] = {
      ...evaluation,
      answers: { ...evaluation.answers, [factorId]: answer },
    }
    updateState({ ...current, evaluations })
  }

  function updateDecisionOverride(index, override) {
    const evaluations = [...current.evaluations]
    const evaluation = evaluations[index] || {
      answers: createNeutralAnswers(),
      override: null,
    }
    evaluations[index] = { ...evaluation, override }
    updateState({ ...current, evaluations })
  }

  function updateCount(key, value) {
    const count = Math.max(0, Math.floor(Number(value) || 0))
    updateState({ ...current, counts: { ...current.counts, [key]: count } })
  }

  function updateScore(index, value) {
    const scores = [...current.scores]
    scores[index] = Number(value)
    updateState({ ...current, scores })
  }

  function functionPointPlainText() {
    return [
      'Function Point Calculation',
      ...FUNCTION_POINT_TYPES.map(({ id, label, weights }) => {
        const details = COMPLEXITY_LEVELS.map((level) => {
          const count = countForLevel(current.counts, id, level)
          return `${level}: ${count} × ${weights[level]} = ${count * weights[level]}`
        })
        return `${label}: ${details.join('; ')}`
      }),
      `UFP = ${functionPoints.ufp}`,
      `∑fi = ${functionPoints.totalGsc}`,
      `CAF = 0.65 + (0.01 × ${functionPoints.totalGsc}) = ${functionPoints.caf.toFixed(2)}`,
      `Final FP = UFP × CAF = ${functionPoints.fp.toFixed(2)}`,
      '',
      'General System Characteristics',
      ...GENERAL_SYSTEM_CHARACTERISTICS.map(
        (name, index) => `${name}: ${current.scores[index]}`,
      ),
    ].join('\n')
  }

  function makeBuyPlainText() {
    return makeVsBuy
      .map((item, index) => {
        const evaluation = current.evaluations[index]
        const answers = evaluation?.answers || createNeutralAnswers()
        const summary = summarizeMakeBuy(item, evaluation)
        return [
          item.item,
          `Recommendation: ${summary.recommendation === 'Make' ? 'MAKE (In-House)' : 'BUY (Third-Party)'}`,
          `Final decision: ${summary.finalDecision === 'Make' ? 'MAKE (In-House)' : 'BUY (Third-Party)'}${summary.isOverridden ? ' (manual override)' : ''}`,
          `Factor breakdown: ${summary.buyCount} Buy vs ${summary.makeCount} Make, ${summary.neutralCount} Neutral`,
          `Decision tree path: ${summary.path}`,
          ...MAKE_BUY_FACTORS.map(
            ({ id, title, question }) =>
              `${title}: ${question} Answer: ${answers[id] || 'Neutral'}`,
          ),
          item.reason || '',
        ]
          .filter(Boolean)
          .join('\n')
      })
      .join('\n\n')
  }

  async function copyPlainText(area, text) {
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
          currentCopy.area === area ? { area, message: '' } : currentCopy,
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
          Expert Helpers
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
        className="flex flex-wrap border-b border-[rgba(31,61,43,0.14)]"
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
            className={`relative z-10 cursor-pointer border-b-2 px-4 py-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] ${
              activeTab === tab.id
                ? 'border-accent text-canvas'
                : 'border-transparent text-canvas/70 hover:text-canvas'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        id="helper-panel-make-buy"
        role="tabpanel"
        aria-labelledby="helper-tab-make-buy"
        tabIndex={0}
        hidden={activeTab !== 'make-buy'}
        className="space-y-4 pt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h4 className="font-display text-lg font-semibold text-canvas">
            Make-or-Buy Evaluation
          </h4>
          <button
            type="button"
            onClick={() => copyPlainText('make-buy', makeBuyPlainText())}
            disabled={makeVsBuy.length === 0}
            className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Copy decision summary
          </button>
        </div>
        <p className="text-base leading-relaxed text-canvas/75">
          For each factor, select which option it favors. Neutral means the
          factor is balanced or still unknown. Ties use the expert suggestion,
          then default to Buy if no suggestion is available.
        </p>
        {copyState.area === 'make-buy' && copyState.message && (
          <p role="status" aria-live="polite" className="text-base text-canvas/80">
            {copyState.message}
          </p>
        )}
        {makeVsBuy.length === 0 ? (
          <p className="text-base text-canvas/75">
            No make or buy suggestions were returned.
          </p>
        ) : (
          <ul className="space-y-4">
            {makeVsBuy.map((item, index) => {
              const evaluation = current.evaluations[index] || {
                answers: createNeutralAnswers(),
                override: null,
              }
              const answers = evaluation.answers || createNeutralAnswers()
              const summary = summarizeMakeBuy(item, evaluation)
              const overrideOptions = [
                { label: 'Use recommendation', value: null },
                { label: 'Override: MAKE', value: 'Make' },
                { label: 'Override: BUY', value: 'Buy' },
              ]

              return (
                <li
                  key={item.req_id || `make-buy-${index}`}
                  className="interactive-card space-y-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-base font-semibold text-canvas">
                        {item.item}
                      </p>
                      <p className="mt-2 text-base leading-relaxed text-canvas/80">
                        {item.reason || 'No additional rationale provided.'}
                      </p>
                    </div>
                    <div className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
                      <p className="text-base font-semibold text-canvas">
                        Recommendation:{' '}
                        {summary.recommendation === 'Make'
                          ? 'MAKE (In-House)'
                          : 'BUY (Third-Party)'}
                      </p>
                      <p className="mt-2 text-base font-semibold text-canvas">
                        Final decision:{' '}
                        {summary.finalDecision === 'Make'
                          ? 'MAKE (In-House)'
                          : 'BUY (Third-Party)'}
                        {summary.isOverridden ? ' (manual override)' : ''}
                      </p>
                      <p className="mt-2 text-sm text-canvas/75">
                        Factor breakdown: {summary.buyCount} Buy vs {summary.makeCount} Make, {summary.neutralCount} Neutral
                      </p>
                      <p className="mt-2 text-base leading-relaxed text-canvas/80">
                        <span className="font-semibold">Decision tree path:</span>{' '}
                        {summary.path}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {MAKE_BUY_FACTORS.map((factor) => (
                      <fieldset
                        key={factor.id}
                        className="rounded-sm border border-[rgba(31,61,43,0.14)] p-4"
                      >
                        <legend className="px-2 text-sm font-semibold text-canvas">
                          {factor.title}
                        </legend>
                        <p className="text-base leading-relaxed text-canvas/80">
                          {factor.question}
                        </p>
                        <div
                          role="group"
                          aria-label={`${factor.title} preference`}
                          className="mt-4 flex flex-wrap gap-2"
                        >
                          {['Make', 'Buy', 'Neutral'].map((answer) => (
                            <button
                              key={answer}
                              type="button"
                              aria-pressed={answers[factor.id] === answer}
                              onClick={() =>
                                updateFactorAnswer(index, factor.id, answer)
                              }
                              className={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
                                answers[factor.id] === answer
                                  ? 'border-accent bg-accent text-white'
                                  : 'border-[rgba(31,61,43,0.2)] text-canvas hover:bg-sand'
                              }`}
                            >
                              {answer}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </div>

                  <fieldset className="border-t border-[rgba(31,61,43,0.14)] pt-4">
                    <legend className="text-sm font-semibold text-canvas">
                      Final decision override
                    </legend>
                    <p className="mt-2 text-base text-canvas/75">
                      Optional. Override the recommendation when your context requires it.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {overrideOptions.map((option) => (
                        <button
                          key={option.label}
                          type="button"
                          aria-pressed={evaluation.override === option.value}
                          onClick={() =>
                            updateDecisionOverride(index, option.value)
                          }
                          className={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
                            evaluation.override === option.value
                              ? 'border-accent bg-accent text-white'
                              : 'border-[rgba(31,61,43,0.2)] text-canvas hover:bg-sand'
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

      <div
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
              Function Point Calculator
            </h4>
            <p className="mt-2 text-base leading-relaxed text-canvas/75">
              Enter counts by complexity. Standard weights are applied automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyPlainText('function-points', functionPointPlainText())}
            className="cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Copy FP calculation
          </button>
        </div>
        {copyState.area === 'function-points' && copyState.message && (
          <p role="status" aria-live="polite" className="text-base text-canvas/80">
            {copyState.message}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {FUNCTION_POINT_TYPES.map(({ id, label, weights }) => {
            const subtotal = COMPLEXITY_LEVELS.reduce(
              (total, level) =>
                total +
                countForLevel(current.counts, id, level) * weights[level],
              0,
            )
            return (
              <div
                key={id}
                className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
              >
                <p className="text-base font-semibold text-canvas">{label}</p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {COMPLEXITY_LEVELS.map((level) => (
                    <label key={level} className="block space-y-2">
                      <span className="micro-label block text-canvas/75">
                        {level} · weight {weights[level]}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        aria-label={`${label}, ${level} count`}
                        value={countForLevel(current.counts, id, level)}
                        onChange={(event) =>
                          updateCount(`${id}-${level}`, event.target.value)
                        }
                        className="w-full rounded-sm border border-[rgba(31,61,43,0.2)] bg-sand px-2 py-2 text-base text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                      />
                    </label>
                  ))}
                </div>
                <p className="mt-4 text-sm font-semibold text-canvas/75">
                  Subtotal: {subtotal}
                </p>
              </div>
            )
          })}
        </div>

        <fieldset className="rounded-sm border border-[rgba(31,61,43,0.14)] p-4">
          <legend className="px-2 text-base font-semibold text-canvas">
            General System Characteristics
          </legend>
          <p className="text-base leading-relaxed text-canvas/75">
            Score each characteristic from 0 to 5.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {GENERAL_SYSTEM_CHARACTERISTICS.map((characteristic, index) => (
              <label key={characteristic} className="block space-y-2">
                <span className="text-base text-canvas">{characteristic}</span>
                <select
                  value={current.scores[index]}
                  onChange={(event) => updateScore(index, event.target.value)}
                  aria-label={`${characteristic} score`}
                  className="w-full cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-4 py-2 text-base text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                >
                  {[0, 1, 2, 3, 4, 5].map((score) => (
                    <option key={score} value={score}>
                      {score}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>

        <div
          aria-live="polite"
          className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h5 className="font-display text-base font-semibold text-canvas">
              Calculation output
            </h5>
            <p className="text-base text-canvas/75">
              Expert estimate: {roughFp.complexity || 'Not provided'}
            </p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <p className="text-base text-canvas">
              UFP: <strong>{functionPoints.ufp}</strong>
            </p>
            <p className="text-base text-canvas">
              ∑fi: <strong>{functionPoints.totalGsc}</strong>
            </p>
            <p className="text-base text-canvas">
              CAF: <strong>{functionPoints.caf.toFixed(2)}</strong>
            </p>
            <p className="text-base font-semibold text-canvas">
              Final FP: <strong>{functionPoints.fp.toFixed(2)}</strong>
            </p>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-canvas/75">
            UFP = Σ(count × weight); CAF = 0.65 + (0.01 × ∑fi); Final FP = UFP × CAF.
          </p>
          <p className="mt-2 text-base leading-relaxed text-canvas/80">
            {roughFp.ufp_estimate ?? 'No separate expert UFP estimate provided.'}
            {roughFp.note ? ` ${roughFp.note}` : ''}
          </p>
          <p className="micro-label mt-4 text-canvas/70">Starter stack</p>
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
      </div>
    </div>
  )
}

export default HelpersTab
