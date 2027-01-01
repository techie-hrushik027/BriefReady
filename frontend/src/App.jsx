import { useState } from 'react'
import OriginalRequestPanel from './components/OriginalRequestPanel.jsx'
import RequestForm from './components/RequestForm.jsx'
import { analyzeBrief } from './utils/api.js'
import { redactSensitiveText } from './utils/redact.js'

function App() {
  const [rawText, setRawText] = useState('')
  const [sentBy, setSentBy] = useState('Client')
  const [readBy, setReadBy] = useState('Developer')
  const [redaction, setRedaction] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState('')

  async function handleAnalyze(event) {
    event.preventDefault()
    setError('')
    setAnalysis(null)

    const result = redactSensitiveText(rawText)
    setRedaction(result)
    setIsAnalyzing(true)

    try {
      const response = await analyzeBrief({
        rawText: result.redactedText,
        sentBy,
        readBy,
      })
      setAnalysis(response)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The brief could not be analyzed. Please try again.',
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleReset() {
    setRawText('')
    setSentBy('Client')
    setReadBy('Developer')
    setRedaction(null)
    setAnalysis(null)
    setError('')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-sm font-bold tracking-wide text-cyan-200">
              BR
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                BriefReady
              </p>
              <p className="text-xs text-slate-400">
                Quote-locked project briefs
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Stateless Session
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(320px,0.92fr)] lg:gap-8 lg:py-10">
        <section className="space-y-5" aria-label="Request input">
          <RequestForm
            rawText={rawText}
            setRawText={setRawText}
            sentBy={sentBy}
            setSentBy={setSentBy}
            readBy={readBy}
            setReadBy={setReadBy}
            onSubmit={handleAnalyze}
            onReset={handleReset}
            isAnalyzing={isAnalyzing}
          />

          {error && (
            <div
              className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
              role="alert"
            >
              {error}
            </div>
          )}

          <OriginalRequestPanel
            redactedText={redaction?.redactedText ?? ''}
            confirmed={analysis?.confirmed}
            unclear={analysis?.unclear}
            redactionCount={redaction?.count ?? 0}
            downgradedCount={analysis?.downgraded_count ?? 0}
          />
        </section>

        <section
          className="flex min-h-[420px] flex-col rounded-2xl border border-white/10 bg-slate-900/50 p-6 sm:p-8"
          aria-label="Results workspace"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                Brief analysis
              </p>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-white">
                Results workspace ready
              </h1>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">
              {analysis ? 'Analysis complete' : 'Workspace'}
            </span>
          </div>

          <div className="my-auto flex flex-col items-center px-4 py-12 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.07] text-cyan-200">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="size-6"
              >
                <path
                  d="M7 3.75h7l4.25 4.5v11A1.75 1.75 0 0 1 16.5 21h-9A1.75 1.75 0 0 1 5.75 19.25v-13.75A1.75 1.75 0 0 1 7.5 3.75Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M14 4v5h4M8.5 13h7M8.5 16.5h5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="max-w-sm text-sm leading-6 text-slate-400">
              Submit a request to prepare its quote-backed brief. Confirmed,
              unclear, and missing requirements will appear here.
            </p>
            {analysis && (
              <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-slate-300">
                <span className="rounded-full bg-white/5 px-3 py-1.5">
                  {analysis.confirmed?.length ?? 0} confirmed
                </span>
                <span className="rounded-full bg-white/5 px-3 py-1.5">
                  {analysis.unclear?.length ?? 0} unclear
                </span>
                <span className="rounded-full bg-white/5 px-3 py-1.5">
                  {analysis.missing?.length ?? 0} missing
                </span>
              </div>
            )}
          </div>
          <p className="border-t border-white/[0.07] pt-4 text-xs text-slate-500">
            Structured results and editing tools are coming in the next slice.
          </p>
        </section>
      </main>
    </div>
  )
}

export default App
