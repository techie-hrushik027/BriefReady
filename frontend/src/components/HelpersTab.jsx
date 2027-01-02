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

const MAKE_BUY_HEURISTICS = [
  {
    id: 'authentication',
    name: 'Authentication / identity',
    pattern: /\b(?:auth(?:entication|orization)?|login|log\s+in|sign[\s-]?in|oauth|sso|password)\b/i,
    recommendation: 'Buy',
    reason: 'Established identity providers reduce security and account-maintenance work.',
  },
  {
    id: 'payments',
    name: 'Payment processing',
    pattern: /\b(?:payments?|checkout|billing|transactions?)\b/i,
    recommendation: 'Buy',
    reason: 'A payment provider handles sensitive transaction and compliance workflows.',
  },
  {
    id: 'email',
    name: 'Email delivery',
    pattern: /\b(?:e-?mail|smtp|mail delivery)\b/i,
    recommendation: 'Buy',
    reason: 'A delivery service provides managed sending, retries, and deliverability.',
  },
  {
    id: 'hosting',
    name: 'Hosting / cloud infrastructure',
    pattern: /\b(?:hosting|hosted|cloud server|deployment|infrastructure)\b/i,
    recommendation: 'Buy',
    reason: 'Managed hosting avoids building and maintaining commodity infrastructure.',
  },
  {
    id: 'sms',
    name: 'SMS delivery',
    pattern: /\b(?:sms|text messages?|one[- ]time passwords?|otp)\b/i,
    recommendation: 'Buy',
    reason: 'An SMS provider manages carrier connections and message delivery.',
  },
  {
    id: 'analytics',
    name: 'Analytics service',
    pattern: /\b(?:analytics|event tracking|usage metrics|product metrics)\b/i,
    recommendation: 'Buy',
    reason: 'An analytics service provides standard collection and reporting tools.',
  },
  {
    id: 'database',
    name: 'Database service',
    pattern: /\b(?:database|databases|data storage|sql|postgres(?:ql)?|mysql|mongodb)\b/i,
    recommendation: 'Buy',
    reason: 'A managed database provides reliable storage, backups, and operational support.',
  },
  {
    id: 'business-workflow',
    name: 'Business logic / domain workflow',
    pattern: /\b(?:business logic|business rules|domain[- ]specific|workflow|approvals?|pricing rules?|eligibility rules?|core competency)\b/i,
    recommendation: 'Make',
    reason: 'Keep differentiating business rules in-house so the team controls changes.',
  },
  {
    id: 'custom-ui',
    name: 'Custom UI / user experience',
    pattern: /\b(?:(?:custom|unique)\s+(?:ui|interface|user interface)|user interface|interface design)\b/i,
    recommendation: 'Make',
    reason: 'A tailored interface should reflect the product’s specific users and workflow.',
  },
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
  const makeVsBuy = getAutomaticMakeBuyItems(data)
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
  return getConciseComponentName(
    item?.item || item?.component || item?.requirement || item?.statement || item?.source_quote,
    index,
  )
}

function getConciseComponentName(text, index) {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,.-]+|[\s:;,.-]+$/g, '')
    .replace(/^(?:people|users?|customers?|clients?)\s+(?:should|must|can|need to|are able to)\s+(?:be able to\s+)?/i, '')
    .replace(/^(?:the\s+)?system\s+(?:should|must|can|shall|will)\s+/i, '')
    .replace(/^(?:the\s+)?(?:application|platform)\s+(?:should|must|can|shall|will)\s+/i, '')
    .replace(/^(?:should|must|can|shall|will|need to|be able to)\s+/i, '')
    .replace(/^(?:create|build|develop|provide|support|enable|allow|manage|submit|track|view|send|process|record|maintain|use|integrate)\s+/i, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .replace(/[.!?].*$/, '')
    .trim()
  if (!cleaned) {
    return `Component ${index + 1}`
  }

  const words = cleaned.match(/[A-Za-z0-9]+(?:['’][A-Za-z]+)?/g) || []
  const titleWords = words.slice(0, 4)
  if (titleWords.length === 1) {
    titleWords.push('Component')
  }
  return titleWords
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function getRequirementComponentNames(text, index) {
  const normalized = String(text || '')
    .replace(/^(?:people|users?|customers?|clients?)\s+(?:should|must|can|need to|are able to)\s+(?:be able to\s+)?/i, '')
    .replace(/^(?:the\s+)?system\s+(?:should|must|can|shall|will)\s+/i, '')
    .replace(/^(?:the\s+)?(?:application|platform)\s+(?:should|must|can|shall|will)\s+/i, '')
    .replace(/[.!?].*$/, '')
  const parts = normalized.split(/\s*,\s*|\s+and\s+/i).filter(Boolean)
  const names = parts
    .map((part) =>
      getConciseComponentName(
        part.replace(/^(?:create|build|develop|provide|support|enable|allow|manage|submit|track|view|send|process|record|maintain|use|integrate)\s+/i, ''),
        index,
      ),
    )
    .filter((name) => name.split(' ').length >= 2)
  return [...new Set(names.map((name) => name.toLowerCase()))].map((key) =>
    names.find((name) => name.toLowerCase() === key),
  )
}

const MAKE_BUY_NOISE_MARKER = /(?:\b(?:staging|test\s+key|api\s+key|redacted|whatsapp|ping\s+me)\b|sk-)/i
const MAKE_BUY_CONTACT_MARKER = /\b(?:email|phone)\b|@|\+\d[\d\s().-]{6,}/i
const MAKE_BUY_FEATURE_CONTEXT = /\b(?:must|should|shall|need(?:s)? to|allow|enable|support|send|sent|deliver|notification|notify|confirm(?:ation)?|login|log in|sign in|auth\w*|verify|store|storing|save|collect|capture|submit|field|number|address|booking|appointment|patient|customer|integration|provider|service|resend|smtp|reset|upload|export)\b/i

function filterMakeBuyNoiseLines(value) {
  return String(value || '')
    .split(/\r?\n/)
    .filter((line) => {
      if (MAKE_BUY_NOISE_MARKER.test(line)) {
        return false
      }
      if (
        MAKE_BUY_CONTACT_MARKER.test(line) &&
        !MAKE_BUY_FEATURE_CONTEXT.test(line)
      ) {
        return false
      }
      return true
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getAutomaticMakeBuyItems(data) {
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []
  const helperItems = Array.isArray(data.expert_helpers?.make_vs_buy)
    ? data.expert_helpers.make_vs_buy
    : []
  const requirements = confirmed
    .map((item, index) => ({
      id: item.id || `confirmed-${index + 1}`,
      component: filterMakeBuyNoiseLines(item.component || ''),
      text: filterMakeBuyNoiseLines(item.statement || item.source_quote || ''),
    }))
    .filter((item) => item.text || item.component)
  const confirmedText = new Set(
    requirements.map(({ text }) => text.trim().toLowerCase()).filter(Boolean),
  )
  helperItems.forEach((item, index) => {
    const text = filterMakeBuyNoiseLines(item.requirement || item.item || '')
    const component = filterMakeBuyNoiseLines(item.item || '')
    if (!text || !confirmedText.has(text.trim().toLowerCase())) {
      if (text || component) {
        requirements.push({
          id: item.req_id || `helper-${index + 1}`,
          component,
          text,
          fallbackRecommendation: item.recommendation,
          fallbackReason: item.reason,
        })
      }
    }
  })

  return requirements.flatMap((requirement, index) => {
    const matches = MAKE_BUY_HEURISTICS.filter(({ pattern }) =>
      pattern.test(requirement.text),
    )
    const inferred =
      matches.length > 0
        ? matches
        : getRequirementComponentNames(
            requirement.component || requirement.text,
            index,
          ).map((name, nameIndex) => ({
              id: `project-specific-${nameIndex + 1}`,
              name,
              recommendation: 'Make',
              reason:
                'Keep project-specific behavior in-house so it can be tailored to the confirmed requirement.',
            }))

    return inferred.map((item, itemIndex) => ({
      req_id: `${requirement.id}-${item.id}`,
      item: item.name,
      requirement: requirement.text,
      recommendation:
        item.recommendation || requirement.fallbackRecommendation || 'Make',
      reason:
        item.reason ||
        requirement.fallbackReason ||
        'Use the existing provider recommendation for this component.',
      sourceIndex: index,
      key: `${requirement.id}-${item.id}-${itemIndex}`,
    }))
  }).reduce((unique, item) => {
    const existing = unique.find(
      (entry) => entry.item.toLowerCase() === item.item.toLowerCase(),
    )
    if (!existing) {
      unique.push(item)
    } else if (
      item.requirement &&
      !existing.requirement.toLowerCase().includes(item.requirement.toLowerCase())
    ) {
      existing.requirement = `${existing.requirement}; ${item.requirement}`
    }
    return unique
  }, [])
}

function HelpersTab({ data, resetKey }) {
  const [helperState, setHelperState] = useState(() =>
    createHelperState(data, resetKey),
  )
  const [makeBuyUi, setMakeBuyUi] = useState(() => ({
    data,
    resetKey,
    selectedIndex: 0,
    page: 1,
    manualReviewOpen: true,
  }))
  const [activeTab, setActiveTab] = useState('make-buy')
  const [copyState, setCopyState] = useState({ area: '', message: '' })
  const copyTimeout = useRef(null)
  const tabRefs = useRef([])
  const current =
    helperState.data === data && helperState.resetKey === resetKey
      ? helperState
      : createHelperState(data, resetKey)
  const currentMakeBuyUi =
    makeBuyUi.data === data && makeBuyUi.resetKey === resetKey
      ? makeBuyUi
      : { data, resetKey, selectedIndex: 0, page: 1, manualReviewOpen: true }
  const helpers = data.expert_helpers || {}
  const makeVsBuy = getAutomaticMakeBuyItems(data)
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []
  const roughFp = helpers.rough_fp || {}
  const selectedIndex = Math.min(
    currentMakeBuyUi.selectedIndex,
    Math.max(0, makeVsBuy.length - 1),
  )
  const manualReviewOpen = currentMakeBuyUi.manualReviewOpen
  const selectedItem = makeVsBuy[selectedIndex]
  const componentName = getComponentName(selectedItem, selectedIndex)
  const evaluation = current.evaluations[selectedIndex] || createEvaluation()
  const selectedFactor = MAKE_BUY_FACTORS[evaluation.step]
  const answersComplete = MAKE_BUY_FACTORS.every(
    ({ id }) => evaluation.answers[id] === 'Yes' || evaluation.answers[id] === 'No',
  )
  const makeBuyResult = answersComplete ? getMakeBuyResult(evaluation) : null
  const makeBuyPageCount = Math.max(1, Math.ceil(makeVsBuy.length / 3))
  const currentMakeBuyPage = Math.min(
    currentMakeBuyUi.page,
    makeBuyPageCount,
  )
  const makeBuyStartIndex = (currentMakeBuyPage - 1) * 3
  const visibleMakeBuyItems = makeVsBuy.slice(
    makeBuyStartIndex,
    makeBuyStartIndex + 3,
  )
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

  function updateMakeBuyUi(update) {
    setMakeBuyUi({ ...currentMakeBuyUi, ...update, data, resetKey })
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
    if (makeVsBuy.length === 0) {
      return ''
    }
    return makeVsBuy
      .map((item, index) => {
        const itemEvaluation =
          current.evaluations[index] || createEvaluation()
        const itemAnswersComplete = MAKE_BUY_FACTORS.every(
          ({ id }) =>
            itemEvaluation.answers[id] === 'Yes' ||
            itemEvaluation.answers[id] === 'No',
        )
        const itemResult = itemAnswersComplete
          ? getMakeBuyResult(itemEvaluation)
          : null
        return [
          `Component: ${getComponentName(item, index)}`,
          `Requirement: ${item.requirement || getComponentName(item, index)}`,
          `Automatic recommendation: ${formatDecision(item.recommendation)}`,
          `Reason: ${item.reason}`,
          ...(itemResult
            ? [
                `Manual final decision: ${formatDecision(itemResult.finalDecision)}${itemEvaluation.override ? ' (manual override)' : ''}`,
                `Factor votes: ${itemResult.makeCount} Make vs ${itemResult.buyCount} Buy`,
                `Decision-tree path: ${itemResult.path.join(' -> ')}`,
              ]
            : []),
        ].join('\n')
      })
      .join('\n\n')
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={makeVsBuy.length === 0}
              onClick={() => copyText('make-buy', copyMakeBuySummary())}
              className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copyState.area === 'make-buy' && copyState.message === 'Copied!'
                ? 'Copied!'
                : 'Copy full summary'}
            </button>
            {makeVsBuy.length > 0 && (
              <label className="flex items-center gap-2 text-sm font-medium text-canvas">
                Select component
                <select
                  value={selectedIndex}
                  onChange={(event) => {
                    const index = Number(event.target.value)
                    updateMakeBuyUi({
                      selectedIndex: index,
                      page: Math.floor(index / 3) + 1,
                      manualReviewOpen: true,
                    })
                  }}
                  className="max-w-[16rem] cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] bg-[#F5EFE2] px-3 py-2 text-sm text-canvas"
                >
                  {makeVsBuy.map((item, index) => (
                    <option key={item.key} value={index}>
                      {getComponentName(item, index)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
        {makeVsBuy.length === 0 ? (
          <p className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 text-base text-canvas/75">
            No confirmed requirements or component recommendations were returned.
          </p>
        ) : (
          <>
            {copyState.area === 'make-buy' && copyState.message && (
              <p role="status" aria-live="polite" className="text-sm text-canvas/75">
                {copyState.message}
              </p>
            )}
            <ul
              key={currentMakeBuyPage}
              className="matrix-page-enter space-y-3"
            >
              {visibleMakeBuyItems.map((item, pageIndex) => {
                const index = makeBuyStartIndex + pageIndex
                const itemEvaluation =
                  current.evaluations[index] || createEvaluation()
                const itemIsComplete = MAKE_BUY_FACTORS.every(
                  ({ id }) =>
                    itemEvaluation.answers[id] === 'Yes' ||
                    itemEvaluation.answers[id] === 'No',
                )
                const itemResult = itemIsComplete
                  ? getMakeBuyResult(itemEvaluation)
                  : null
                return (
                  <li
                    key={item.key}
                    className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="micro-label text-canvas/70">
                          COMPONENT {index + 1}
                        </p>
                        <h5 className="mt-2 break-words font-display text-lg font-semibold text-canvas">
                          {getComponentName(item, index)}
                        </h5>
                      </div>
                      <span
                        title={
                          item.recommendation === 'Buy'
                            ? 'Buy / use a third-party provider'
                            : 'Make in-house'
                        }
                        aria-label={
                          item.recommendation === 'Buy'
                            ? 'BUY, use a third-party provider'
                            : 'MAKE, build in-house'
                        }
                        className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                          item.recommendation === 'Buy'
                            ? 'border-accent bg-accent-hover text-white'
                            : 'border-canvas bg-canvas text-sand'
                        }`}
                      >
                        {item.recommendation === 'Buy' ? 'BUY' : 'MAKE'}
                      </span>
                    </div>
                    <p className="mt-3 break-words text-sm leading-relaxed text-canvas/80">
                      <span className="font-semibold">Requirement:</span>{' '}
                      {item.requirement}
                    </p>
                    <p className="mt-2 break-words text-sm leading-relaxed text-canvas/75">
                      {item.reason}
                    </p>
                    {itemResult && (
                      <p className="mt-2 text-sm font-semibold text-canvas">
                        Manual decision: {formatDecision(itemResult.finalDecision)}
                        {itemEvaluation.override ? ' (override)' : ''}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        updateMakeBuyUi({
                          selectedIndex: index,
                          manualReviewOpen: true,
                        })
                      }
                      className="relative z-10 mt-3 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-xs font-semibold text-canvas hover:bg-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                    >
                      {selectedIndex === index ? 'Selected component' : 'Answer questions'}
                    </button>
                  </li>
                )
              })}
            </ul>
            {makeVsBuy.length > 3 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p aria-live="polite" className="text-sm text-canvas/75">
                  Showing {makeBuyStartIndex + 1}-
                  {Math.min(makeBuyStartIndex + 3, makeVsBuy.length)} of{' '}
                  {makeVsBuy.length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentMakeBuyPage === 1}
                    onClick={() => {
                      updateMakeBuyUi({
                        page: currentMakeBuyPage - 1,
                        manualReviewOpen: true,
                      })
                    }}
                    className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentMakeBuyPage === makeBuyPageCount}
                    onClick={() => {
                      updateMakeBuyUi({
                        page: currentMakeBuyPage + 1,
                        manualReviewOpen: true,
                      })
                    }}
                    className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
            {manualReviewOpen && selectedItem && (
              <section className="analysis-result-card space-y-4 rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="micro-label text-canvas/70">
                      MANUAL REVIEW
                    </p>
                    <h5 className="mt-2 break-words font-display text-lg font-semibold text-canvas">
                      {componentName}
                    </h5>
                    <p className="mt-2 break-words text-sm leading-relaxed text-canvas/75">
                      {selectedItem.requirement}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={makeVsBuy.length < 2}
                    onClick={() => {
                      const index = (selectedIndex + 1) % makeVsBuy.length
                      updateMakeBuyUi({
                        selectedIndex: index,
                        page: Math.floor(index / 3) + 1,
                        manualReviewOpen: true,
                      })
                    }}
                    className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next Component
                  </button>
                </div>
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
                  className="analysis-result-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4 sm:p-6"
                >
                  <p className="micro-label text-canvas/70">
                    {selectedFactor.title}
                  </p>
                  <h6 className="mt-3 font-display text-lg font-semibold text-canvas">
                    {selectedFactor.question}
                  </h6>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {['Yes', 'No'].map((answer) => (
                      <button
                        key={answer}
                        type="button"
                        aria-pressed={
                          evaluation.answers[selectedFactor.id] === answer
                        }
                        onClick={() => updateAnswer(selectedFactor.id, answer)}
                        className={`relative z-10 cursor-pointer rounded-sm border px-5 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${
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
                <div className="flex flex-wrap justify-between gap-3">
                  <button
                    type="button"
                    disabled={evaluation.step === 0}
                    onClick={() => moveMakeBuyStep(-1)}
                    className="pointer-events-auto relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={evaluation.answers[selectedFactor.id] === null}
                    onClick={() => moveMakeBuyStep(1)}
                    className="pointer-events-auto relative z-10 cursor-pointer rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {evaluation.step === MAKE_BUY_FACTORS.length - 1
                      ? 'Show recommendation'
                      : 'Next'}
                  </button>
                </div>
                {evaluation.completed && makeBuyResult && (
                  <div className="space-y-3 border-t border-[rgba(31,61,43,0.14)] pt-4">
                    <p className="font-display text-lg font-semibold text-canvas">
                      Manual recommendation: {formatDecision(makeBuyResult.recommendation)}
                    </p>
                    <p className="text-sm font-semibold text-canvas">
                      Final decision: {formatDecision(makeBuyResult.finalDecision)}
                      {evaluation.override ? ' (manual override)' : ''}
                    </p>
                    <p className="text-sm text-canvas/75">
                      Factor votes: {makeBuyResult.makeCount} Make vs{' '}
                      {makeBuyResult.buyCount} Buy
                    </p>
                    <p className="break-words text-sm leading-relaxed text-canvas/80">
                      <span className="font-semibold">Decision-tree path:</span>{' '}
                      {makeBuyResult.path.join(' → ')}
                    </p>
                    <details className="border-t border-[rgba(31,61,43,0.14)] pt-3">
                      <summary className="cursor-pointer rounded-sm py-2 text-sm font-semibold text-canvas">
                        Change decision manually
                      </summary>
                      <label className="mt-3 block space-y-2 text-sm font-medium text-canvas">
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
                  </div>
                )}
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

        <section className="interactive-card rounded-sm border border-[rgba(31,61,43,0.14)] bg-sand p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h5 className="font-display text-lg font-semibold text-canvas">
              AUTOMATIC FP SUMMARY
            </h5>
            <button
              type="button"
              onClick={() => copyText('auto-fp', autoText)}
              className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              Copy estimate
            </button>
          </div>
          {copyState.area === 'auto-fp' && copyState.message && (
            <p role="status" aria-live="polite" className="mt-4 text-base text-canvas/80">
              {copyState.message}
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
          <p className="mt-3 text-sm leading-relaxed text-canvas/75">
            Final FP = UFP × CAF. Counts use Average weights and CAF 0.65 until
            the manual factors are reviewed.
          </p>
        </section>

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
                className="pointer-events-auto relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {current.manualStep === 1 && current.gscStep > 0
                  ? 'Previous factor'
                  : 'Previous'}
              </button>
              {current.manualStep < 2 && (
                <button
                  type="button"
                  onClick={() => moveManualStep(1)}
                  className="pointer-events-auto relative z-10 cursor-pointer rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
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
