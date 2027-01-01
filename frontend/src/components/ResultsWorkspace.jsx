import { useRef, useState } from 'react'
import ConfirmedMatrixTab from './ConfirmedMatrixTab.jsx'
import EditableBriefTab from './EditableBriefTab.jsx'
import RewritesQuestionsTab from './RewritesQuestionsTab.jsx'

const TABS = [
  { id: 'confirmed', label: 'Confirmed Matrix' },
  { id: 'editable', label: 'Editable Brief' },
  { id: 'rewrites', label: 'Rewrites & Questions' },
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

function ResultsWorkspace({ data, isLoading = false, error = '' }) {
  const [activeTab, setActiveTab] = useState('confirmed')
  const tabRefs = useRef([])
  const hasData =
    data !== null &&
    typeof data === 'object' &&
    !Array.isArray(data)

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
    setActiveTab(TABS[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section
      className="flex min-h-[420px] flex-col rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-6 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-7"
      aria-label="Results workspace"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-canvas/70">
            Brief analysis
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold">
            Results workspace
          </h2>
        </div>
        <span
          className={`rounded-sm px-2.5 py-1 text-xs font-semibold ${
            hasData
              ? 'bg-accent text-black'
              : 'border border-[rgba(31,61,43,0.16)] text-canvas/75'
          }`}
        >
          {isLoading
            ? 'Analyzing'
            : hasData
              ? 'Analysis ready'
              : 'Waiting for input'}
        </span>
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
        <div className="mt-5">
          <div
            role="tablist"
            aria-label="Brief result sections"
            className="flex overflow-x-auto border-b border-[rgba(31,61,43,0.14)]"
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
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`relative shrink-0 border-b-2 px-3 py-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] ${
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
            id="panel-confirmed"
            role="tabpanel"
            aria-labelledby="tab-confirmed"
            tabIndex={0}
            hidden={activeTab !== 'confirmed'}
            className="pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ConfirmedMatrixTab
              confirmed={data.confirmed}
              unclear={data.unclear}
              downgradedCount={data.downgraded_count}
            />
          </div>
          <div
            id="panel-editable"
            role="tabpanel"
            aria-labelledby="tab-editable"
            tabIndex={0}
            hidden={activeTab !== 'editable'}
            className="pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <EditableBriefTab data={data} />
          </div>
          <div
            id="panel-rewrites"
            role="tabpanel"
            aria-labelledby="tab-rewrites"
            tabIndex={0}
            hidden={activeTab !== 'rewrites'}
            className="pt-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <RewritesQuestionsTab
              unclear={data.unclear}
              missing={data.missing}
            />
          </div>
        </div>
      )}

      {!isLoading && !error && !hasData && (
        <p className="mt-auto border-t border-[rgba(31,61,43,0.14)] pt-4 text-xs leading-relaxed text-canvas/70">
          Request text is redacted in your browser before analysis.
        </p>
      )}
    </section>
  )
}

export default ResultsWorkspace
