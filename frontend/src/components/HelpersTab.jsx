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

const MAKE_BUY_COMPONENT_CATALOG = [
  {
    id: 'authentication',
    name: 'Authentication & Identity',
    pattern: /\b(?:auth(?:entication|orization)?|login|log\s+in|sign[\s-]?in|oauth|sso|password|two[- ]factor|2fa)\b/i,
    recommendation: 'Buy',
    reason: 'Established identity providers reduce security and account-maintenance work.',
  },
  {
    id: 'database',
    name: 'Database Service',
    pattern: /\b(?:databases?|postgres(?:ql)?|mysql|mongodb|sqlite|sql database|data storage|records? table)\b/i,
    recommendation: 'Buy',
    reason: 'A managed database provides reliable storage, backups, and operational support.',
  },
  {
    id: 'hosting',
    name: 'Hosting & Cloud Infrastructure',
    pattern: /\b(?:hosting|hosted|cloud|server|deployment|deploy|infrastructure|vercel|railway|aws|azure|netlify)\b/i,
    recommendation: 'Buy',
    reason: 'Managed hosting avoids building and maintaining commodity infrastructure.',
  },
  {
    id: 'email',
    name: 'Email Delivery',
    pattern: /\b(?:e-?mail\s+(?:delivery|notifications?|service|provider)|confirmation e-?mails?|sending e-?mails?|smtp|resend|sendgrid|postmark)\b/i,
    recommendation: 'Buy',
    reason: 'A delivery service provides managed sending, retries, and deliverability.',
  },
  {
    id: 'payments',
    name: 'Payments & Billing',
    pattern: /\b(?:payments?|checkout|billing|transactions?|stripe|razorpay|paypal)\b/i,
    recommendation: 'Buy',
    reason: 'A payment provider handles sensitive transaction and compliance workflows.',
  },
  {
    id: 'appointment-booking',
    name: 'Appointment Booking',
    pattern: /\b(?:appointments?|booking|reservations?|time slots?|scheduling|calendar booking)\b/i,
    recommendation: 'Make',
    reason: 'Keep the product-specific booking flow in-house so it fits the team workflow.',
  },
  {
    id: 'file-storage',
    name: 'File Upload & Storage',
    pattern: /\b(?:file upload|upload files?|document upload|file storage|store files?|object storage|cloud storage)\b/i,
    recommendation: 'Buy',
    reason: 'Managed storage handles file durability, access control, and delivery.',
  },
  {
    id: 'analytics',
    name: 'Analytics & Charts',
    pattern: /\b(?:analytics|pie charts?|charts?|graphs?|event tracking|usage metrics|product metrics)\b/i,
    recommendation: 'Buy',
    reason: 'An analytics service provides standard collection and reporting tools.',
  },
  {
    id: 'report-export',
    name: 'PDF / Report Export',
    pattern: /\b(?:pdf|reports?|reporting|export reports?|download reports?)\b/i,
    recommendation: 'Buy',
    reason: 'A proven export library or service handles common document formats.',
  },
  {
    id: 'notifications',
    name: 'Notifications & SMS',
    pattern: /\b(?:notifications?|notify|sms|text messages?|one[- ]time passwords?|otp|alerts?)\b/i,
    recommendation: 'Buy',
    reason: 'A delivery provider manages channels, retries, and message status.',
  },
  {
    id: 'admin-dashboard',
    name: 'Admin Dashboard',
    pattern: /\b(?:admin dashboard|staff dashboard|admin panel|admin portal|staff portal|back office|(?:staff|administrators?)\s+(?:can\s+|must\s+be\s+able\s+to\s+)?(?:view|manage)\b.{0,48}\b(?:table|requests?|users?|appointments?|orders?)\b)/i,
    recommendation: 'Make',
    reason: 'A focused operations interface should match the project-specific staff workflow.',
  },
  {
    id: 'search-filtering',
    name: 'Search & Filtering',
    pattern: /\b(?:search|filter(?:ing)?|query|sort(?:ing)?|find records?)\b/i,
    recommendation: 'Make',
    reason: 'Search and filtering behavior should fit the product data and user workflow.',
  },
  {
    id: 'third-party-api',
    name: 'Third-Party API Integration',
    pattern: /\b(?:third[- ]party api|external api|api integration|integrat\w+ with (?:an? )?api|vendor integration)\b/i,
    recommendation: 'Buy',
    reason: 'Use the provider interface and tools for external service integration.',
  },
  {
    id: 'responsive-frontend',
    name: 'Responsive Web Frontend',
    pattern: /\b(?:responsive web|web application|web app|frontend|front end|website|web pages?)\b/i,
    recommendation: 'Make',
    reason: 'The frontend is product-specific and should express the required user experience.',
  },
  {
    id: 'cms',
    name: 'CMS / Content Management',
    pattern: /\b(?:cms|content management|content editor|publish content|manage content)\b/i,
    recommendation: 'Buy',
    reason: 'Use a content workflow that fits the people who maintain the project content.',
  },
  {
    id: 'custom-workflow',
    name: 'Custom Product Workflow',
    pattern: /\b(?:business logic|business rules|domain[- ]specific workflow|core competency)\b/i,
    recommendation: 'Make',
    reason: 'Keep differentiating business rules in-house so the team controls changes.',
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

function getComponentName(item) {
  return String(item?.item || '')
}

const MAKE_BUY_NOISE_LINE_PATTERN = /(?:[$₹]|\b(?:budgets?|costs?|pricing|prices?|approv(?:ed|al)|finalized|invoices?|usd|inr|launch|deadline|timeline|schedule|date|january|february|march|april|june|july|august|september|october|november|december|staging|test\s+key|api\s+key|redacted|whatsapp|ping\s+me|target\s+launch)\b|may\s+\d{1,2}\b|sk-)/i
const MAKE_BUY_META_ONLY_PATTERN = /\b(?:we\s+are\s+ready|scope|assets|and\s+contact|must\s+be|page\s+load\s+time|target\s+launch|for\s+staging)\b/i
const MAKE_BUY_CONTACT_PATTERN = /\b(?:email|phone)\b|@|\+\d[\d\s().-]{6,}/i
const MAKE_BUY_EXPLICIT_NAME_BLOCKER = /(?:\d|[$₹]|\b(?:budgets?|costs?|pricing|prices?|approv(?:ed|al)|finalized|invoices?|usd|inr|launch|deadline|timeline|schedule|date|january|february|march|april|may|june|july|august|september|october|november|december|staging|test\s+key|api\s+key|redacted|whatsapp|ping\s+me|target\s+launch|we\s+are\s+ready|scope|assets|and\s+contact|must\s+be|page\s+load\s+time|component)\b|sk-)/i
const MAKE_BUY_COMPONENT_NOUN_PATTERN = /\b(?:form|portal|dashboard|service|provider|integration|module|system|frontend|backend|booking|workflow|management|export|delivery|identity|storage|search|analytics|billing|report|notification|filtering|upload|content|account|profile|catalog|calendar|scheduling|payment|checkout|authentication|app|application|editor|verification|messaging|email|database|hosting|cloud|api|chart|file|user|role|access|monitoring|audit|queue|inventory|order|ticket|support)\b/i
const MAKE_BUY_SENTENCE_START_PATTERN = /^(?:we|are|ready|to|and|or|but|the|a|an|this|that|these|those|for|with|from|in|on|by|should|must|can|will|users?|people|patients?|staff|build|create|provide|support|allow|enable|system)\b/i

function getMakeBuySearchText(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((line) => {
      if (!line || MAKE_BUY_NOISE_LINE_PATTERN.test(line)) {
        return false
      }
      const hasCatalogComponent = MAKE_BUY_COMPONENT_CATALOG.some(({ pattern }) =>
        pattern.test(line),
      )
      if (MAKE_BUY_META_ONLY_PATTERN.test(line) && !hasCatalogComponent) {
        return false
      }
      return !MAKE_BUY_CONTACT_PATTERN.test(line) || hasCatalogComponent
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getCleanExplicitComponentName(value) {
  const candidate = String(value || '').replace(/\s+/g, ' ').trim()
  if (
    candidate.length < 4 ||
    candidate.length > 64 ||
    /[.!?:;]/.test(candidate) ||
    !/^[A-Za-z][A-Za-z&/() -]*$/.test(candidate) ||
    MAKE_BUY_EXPLICIT_NAME_BLOCKER.test(candidate) ||
    !MAKE_BUY_COMPONENT_NOUN_PATTERN.test(candidate) ||
    MAKE_BUY_SENTENCE_START_PATTERN.test(candidate)
  ) {
    return ''
  }

  const words = candidate.match(/[A-Za-z]+/g) || []
  if (words.length < 2 || words.length > 6) {
    return ''
  }

  const acronyms = new Set(['api', 'cms', 'pdf', 'sms', 'ui', 'sso', 'oauth', 'sql'])
  return candidate
    .split(' ')
    .map((word) =>
      acronyms.has(word.toLowerCase())
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(' ')
    .replace(/\s*([&/])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim()
}

function getAutomaticMakeBuyItems(data) {
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []
  const helperItems = Array.isArray(data.expert_helpers?.make_vs_buy)
    ? data.expert_helpers.make_vs_buy
    : []
  const sources = [
    ...confirmed.map((item, index) => ({
      id: item.id || `confirmed-${index + 1}`,
      text: getMakeBuySearchText(item.statement || item.source_quote || ''),
    })),
    ...helperItems.map((item, index) => ({
      id: item.req_id || `helper-${index + 1}`,
      text: getMakeBuySearchText(`${item.item || ''} ${item.requirement || ''}`),
      helperItem: item,
    })),
  ].filter((source) => source.text)

  const catalogItems = MAKE_BUY_COMPONENT_CATALOG.flatMap((component, index) => {
    const matches = sources.filter(({ text }) => component.pattern.test(text))
    if (matches.length === 0) {
      return []
    }

    const matchingHelper = matches.find((source) => source.helperItem)?.helperItem
    const requirementText = [...new Set(matches.map(({ text }) => text))].join('; ')
    return [{
      req_id: matches[0].id,
      item: component.name,
      requirement: requirementText,
      recommendation:
        matchingHelper?.recommendation || component.recommendation,
      reason: matchingHelper?.reason || component.reason,
      sourceIndex: index,
      key: `catalog-${component.id}`,
    }]
  })

  const catalogPatterns = MAKE_BUY_COMPONENT_CATALOG.map(({ pattern }) => pattern)
  const explicitItems = helperItems.flatMap((helperItem, index) => {
    const name = getCleanExplicitComponentName(helperItem.item)
    if (
      !name ||
      catalogPatterns.some((pattern) => pattern.test(helperItem.item || ''))
    ) {
      return []
    }

    return [{
      req_id: helperItem.req_id || `helper-${index + 1}`,
      item: name,
      requirement: getMakeBuySearchText(
        helperItem.requirement || helperItem.item || '',
      ),
      recommendation:
        helperItem.recommendation === 'Buy' ? 'Buy' : 'Make',
      reason:
        helperItem.reason ||
        'Review the project-specific feature against the seven Make-or-Buy factors.',
      sourceIndex: MAKE_BUY_COMPONENT_CATALOG.length + index,
      key: `explicit-${name.toLowerCase()}`,
    }]
  })

  return [...catalogItems, ...explicitItems].reduce((unique, item) => {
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
