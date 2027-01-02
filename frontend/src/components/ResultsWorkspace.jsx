import { useRef, useState } from 'react'
import ConfirmedMatrixTab from './ConfirmedMatrixTab.jsx'
import EditableBriefTab from './EditableBriefTab.jsx'
import HelpersTab from './HelpersTab.jsx'
import RewritesQuestionsTab from './RewritesQuestionsTab.jsx'
import TermGuideModal from './TermGuideModal.jsx'

const TABS = [
  { id: 'requirements', label: 'REQUIREMENTS' },
  { id: 'editable', label: 'EDITABLE BRIEF' },
  { id: 'rewrites', label: 'REWRITES & QUESTIONS' },
  { id: 'helpers', label: 'HELPERS' },
]

function ResultsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Preparing analysis results"
      className="space-y-5 py-5"
    >
      <p className="text-sm font-medium text-canvas/80">
        Analyzing the redacted request...
      </p>
      <div aria-hidden="true" className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="h-16 rounded-sm bg-[#D6C6A8]" />
          <div className="h-16 rounded-sm bg-[#D6C6A8]" />
          <div className="h-16 rounded-sm bg-[#D6C6A8]" />
        </div>
        <div className="space-y-2 border-t border-[rgba(31,61,43,0.14)] pt-4">
          <div className="h-3 w-32 rounded-sm bg-[#D6C6A8]" />
          <div className="h-10 w-full rounded-sm bg-[#D6C6A8]" />
          <div className="h-10 w-full rounded-sm bg-[#D6C6A8]" />
          <div className="h-10 w-5/6 rounded-sm bg-[#D6C6A8]" />
        </div>
      </div>
    </div>
  )
}

function ResultsWorkspace({
  data,
  isLoading = false,
  error = '',
  onMajorAction = () => {},
}) {
  const [activeTab, setActiveTab] = useState('requirements')
  const [helpersResetKey, setHelpersResetKey] = useState(0)
  const [isTermGuideOpen, setIsTermGuideOpen] = useState(false)
  const tabRefs = useRef([])
  const hasData =
    data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data)

  function selectTab(tabId) {
    if (tabId !== activeTab) {
      onMajorAction()
      setActiveTab(tabId)
    }
  }

  function handleTabKeyDown(event, currentIndex) {
    let nextIndex
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % TABS.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex + TABS.length - 1) % TABS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1
    } else {
      return
    }

    event.preventDefault()
    selectTab(TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section
      className="flex min-h-[420px] min-w-0 flex-col rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-4 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-6 lg:p-7"
      aria-label="Results workspace"
    >
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-canvas/70">
            ANALYSIS RESULTS
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold">
            RESULTS WORKSPACE
          </h2>
        </div>
        <div className="flex flex-wrap items-center justify-start gap-2 sm:justify-end">
          {hasData && (
            <button
              type="button"
              onClick={() => setIsTermGuideOpen(true)}
              aria-haspopup="dialog"
              className="relative z-10 cursor-pointer rounded-sm border border-[rgba(31,61,43,0.2)] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              TERM GUIDE
            </button>
          )}
          <span
            className={`rounded-sm px-2.5 py-1 text-xs font-semibold ${
              hasData
                ? 'bg-accent text-black'
                : 'border border-[rgba(31,61,43,0.16)] text-canvas/75'
            }`}
          >
            {isLoading
              ? 'ANALYZING'
              : hasData
                ? 'ANALYSIS READY'
                : 'WAITING FOR INPUT'}
          </span>
        </div>
      </div>

      {isLoading ? (
        <ResultsSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="my-auto rounded-sm border border-[#D7BE8F] bg-[#F5EFE2] px-4 py-3 text-sm leading-relaxed text-canvas"
        >
          {error}
        </div>
      ) : !hasData ? (
        <div className="my-auto py-12 text-center">
          <p className="mx-auto max-w-md text-sm leading-relaxed text-canvas/80">
            Your verified requirements, editable brief, and client questions
            will appear here after analysis.
          </p>
        </div>
      ) : (
        <div className="mt-5 min-w-0">
          <div
            role="tablist"
            aria-label="Results sections"
            className="grid w-full grid-cols-2 gap-1 border-b border-[rgba(31,61,43,0.14)] sm:flex sm:flex-wrap sm:gap-0"
          >
            {TABS.map((tab, index) => (
              <button
                key={tab.id}
                ref={(element) => {
                  tabRefs.current[index] = element
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`panel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                onClick={() => selectTab(tab.id)}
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

          <div
            id="panel-requirements"
            role="tabpanel"
            aria-labelledby="tab-requirements"
            tabIndex={0}
            hidden={activeTab !== 'requirements'}
            className="min-w-0 pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ConfirmedMatrixTab data={data} />
          </div>
          <div
            id="panel-editable"
            role="tabpanel"
            aria-labelledby="tab-editable"
            tabIndex={0}
            hidden={activeTab !== 'editable'}
            className="min-w-0 pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <EditableBriefTab
              data={data}
              onResetHelpers={() => setHelpersResetKey((current) => current + 1)}
            />
          </div>
          <div
            id="panel-rewrites"
            role="tabpanel"
            aria-labelledby="tab-rewrites"
            tabIndex={0}
            hidden={activeTab !== 'rewrites'}
            className="min-w-0 pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <RewritesQuestionsTab
              unclear={data.unclear}
              missing={data.missing}
              analysisKey={data}
            />
          </div>
          <div
            id="panel-helpers"
            role="tabpanel"
            aria-labelledby="tab-helpers"
            tabIndex={0}
            hidden={activeTab !== 'helpers'}
            className="min-w-0 pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <HelpersTab data={data} resetKey={helpersResetKey} />
          </div>
        </div>
      )}

      {!isLoading && !error && !hasData && (
        <p className="mt-auto border-t border-[rgba(31,61,43,0.14)] pt-4 text-xs leading-relaxed text-canvas/70">
          Request text is redacted in your browser before analysis.
        </p>
      )}
      {isTermGuideOpen && (
        <TermGuideModal onClose={() => setIsTermGuideOpen(false)} />
      )}
    </section>
  )
}

export default ResultsWorkspace
