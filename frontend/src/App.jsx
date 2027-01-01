import { useCallback, useEffect, useRef, useState } from 'react'
import OriginalRequestPanel from './components/OriginalRequestPanel.jsx'
import RequestForm from './components/RequestForm.jsx'
import { analyzeBrief } from './utils/api.js'
import { redactSensitiveText } from './utils/redact.js'

function PolicyDialog({ title, children, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    const handleClose = () => onClose()
    dialog?.addEventListener('close', handleClose)
    if (dialog && !dialog.open) {
      dialog.showModal()
    }

    return () => {
      dialog?.removeEventListener('close', handleClose)
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="policy-dialog-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto max-h-[85vh] w-[min(92vw,40rem)] max-w-none overflow-y-auto rounded-md border border-[#D6C6A8] bg-sand p-0 text-canvas backdrop:bg-canvas/85"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#D6C6A8] px-5 py-4">
        <h2 id="policy-dialog-title" className="font-display text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="rounded-sm border border-[#D6C6A8] px-3 py-1.5 text-sm font-medium text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        >
          Close
        </button>
      </div>
      <div className="space-y-4 px-5 py-5 text-sm leading-6 text-canvas">
        {children}
      </div>
    </dialog>
  )
}

function ResultsSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Preparing analysis results"
      className="my-auto space-y-5"
    >
      <p className="text-sm font-medium text-canvas/80">
        Analyzing the redacted request...
      </p>
      <div aria-hidden="true" className="space-y-4">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded-sm bg-[#D6C6A8]" />
          <div className="h-5 w-3/4 rounded-sm bg-[#D6C6A8]" />
          <div className="h-4 w-full rounded-sm bg-[#D6C6A8]" />
          <div className="h-4 w-5/6 rounded-sm bg-[#D6C6A8]" />
        </div>
        <div className="space-y-2 border-t border-[rgba(31,61,43,0.14)] pt-4">
          <div className="h-3 w-24 rounded-sm bg-[#D6C6A8]" />
          <div className="h-4 w-full rounded-sm bg-[#D6C6A8]" />
          <div className="h-4 w-2/3 rounded-sm bg-[#D6C6A8]" />
        </div>
      </div>
    </div>
  )
}

function App() {
  const [rawText, setRawText] = useState('')
  const [sentBy, setSentBy] = useState('Client')
  const [readBy, setReadBy] = useState('Developer')
  const [redaction, setRedaction] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [activePolicy, setActivePolicy] = useState(null)
  const closePolicy = useCallback(() => setActivePolicy(null), [])

  async function handleAnalyze(event) {
    event.preventDefault()
    setError('')
    setAnalysis(null)

    const result = redactSensitiveText(rawText)
    setRedaction(result)
    setIsLoading(true)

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
      setIsLoading(false)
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
    <div className="min-h-screen bg-transparent text-sand">
      <header className="border-b border-divider bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-sm border border-sand-border bg-sand font-display text-sm font-bold text-canvas">
              BR
            </div>
            <div>
              <p className="font-display text-base font-semibold text-sand">
                BriefReady
              </p>
              <p className="text-xs text-sand-muted">
                Quote-locked project briefs
              </p>
            </div>
          </div>
          <nav
            aria-label="Primary"
            className="flex flex-wrap items-center gap-2 text-xs font-medium"
          >
            <a
              href="#workspace"
              className="inline-flex items-center gap-2 rounded-full border border-divider px-3 py-1.5 text-sand transition-colors hover:border-sand-border focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
              Workspace
            </a>
            <a
              href="#how-it-works"
              className="rounded-full border border-divider px-3 py-1.5 text-sand-muted transition-colors hover:border-sand-border hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              How it works
            </a>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setActivePolicy('privacy')}
              className="inline-flex items-center gap-2 rounded-full border border-divider px-3 py-1.5 text-sand-muted transition-colors hover:border-sand-border hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
              Stateless Session
            </button>
          </nav>
        </div>
      </header>

      <section
        aria-labelledby="hero-heading"
        className="mx-auto max-w-6xl px-6 py-14 text-center sm:py-16"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sand-muted">
          Quote-Locked <span aria-hidden="true">·</span> Client-Side Redaction{' '}
          <span aria-hidden="true">·</span> Zero Retention
        </p>
        <h1
          id="hero-heading"
          className="mx-auto mt-5 max-w-2xl font-display text-4xl leading-tight tracking-tight text-sand sm:text-5xl"
        >
          Turn messy requests into quote-locked briefs.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-sand-muted sm:text-base">
          BriefReady turns informal client requests into quote-locked briefs
          without storing session data.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#workspace"
            className="rounded-sm bg-accent px-4 py-2.5 text-sm font-bold text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 hover:bg-accent-hover hover:text-white"
          >
            Start analyzing
          </a>
          <a
            href="#how-it-works"
            className="rounded-sm border border-sand-border px-4 py-2.5 text-sm font-medium text-sand transition-colors hover:border-sand hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            How it works
          </a>
        </div>
        <ul
          id="how-it-works"
          aria-label="Engineering safeguards"
          className="mx-auto mt-8 flex max-w-3xl list-none flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-divider pt-5 text-xs text-sand-muted"
        >
          <li>Browser-side PII redaction</li>
          <li>Exact-quote verification</li>
          <li>Stateless API</li>
        </ul>
      </section>

      <main
        id="workspace"
        className="mx-auto grid max-w-6xl scroll-mt-6 grid-cols-1 gap-5 px-6 pb-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(320px,0.92fr)] lg:gap-7"
      >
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
            isLoading={isLoading}
          />

          {error && (
            <div
              className="rounded-sm border border-[#D6C6A8] bg-[#E9D5AB] px-4 py-3 text-sm text-canvas"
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
          className="flex min-h-[420px] flex-col rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-6 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-7"
          aria-label="Results workspace"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-canvas/75">
                Brief analysis
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold">
                Results workspace ready
              </h2>
            </div>
            <span
              className={`rounded-sm px-2.5 py-1 text-xs font-semibold ${
                analysis
                  ? 'bg-accent text-black'
                  : 'border border-[#D6C6A8] text-canvas'
              }`}
            >
              {analysis ? 'Analysis complete' : 'Workspace'}
            </span>
          </div>

          {isLoading ? (
            <ResultsSkeleton />
          ) : (
            <div className="my-auto flex flex-col items-center px-4 py-12 text-center">
              <p className="max-w-sm text-sm leading-6 text-canvas/80">
                Submit a request to prepare its quote-backed brief. Confirmed,
                unclear, and missing requirements will appear here.
              </p>
              {analysis && (
                <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
                  <span className="rounded-sm border border-[#D6C6A8] px-2.5 py-1.5">
                    {analysis.confirmed?.length ?? 0} confirmed
                  </span>
                  <span className="rounded-sm border border-[#D6C6A8] px-2.5 py-1.5">
                    {analysis.unclear?.length ?? 0} unclear
                  </span>
                  <span className="rounded-sm border border-[#D6C6A8] px-2.5 py-1.5">
                    {analysis.missing?.length ?? 0} missing
                  </span>
                </div>
              )}
            </div>
          )}

          <p className="border-t border-[rgba(31,61,43,0.14)] pt-4 text-xs text-canvas/75">
            Structured results and editing tools are coming in the next slice.
          </p>
        </section>
      </main>

      <footer className="border-t border-divider bg-canvas">
        <nav
          aria-label="Legal and contact"
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-6 py-6 text-sm text-sand-muted"
        >
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setActivePolicy('privacy')}
            className="underline decoration-sand-muted/50 underline-offset-4 transition-colors hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setActivePolicy('terms')}
            className="underline decoration-sand-muted/50 underline-offset-4 transition-colors hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Terms of Service
          </button>
          <a
            href="mailto:kaprehrushikeshwork@gmail.com"
            className="underline decoration-sand-muted/50 underline-offset-4 transition-colors hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Contact
          </a>
        </nav>
      </footer>

      {activePolicy === 'privacy' && (
        <PolicyDialog
          title="Privacy Policy"
          onClose={closePolicy}
        >
          <p>
            Sensitive details detected by the browser redaction step are
            replaced before analysis. The original-to-placeholder map stays in
            browser memory and is not sent with the request.
          </p>
          <p>
            The redacted request and selected roles are sent to the configured
            analysis service. BriefReady does not save a server-side session.
            Review the configured provider terms before submitting confidential
            information.
          </p>
        </PolicyDialog>
      )}

      {activePolicy === 'terms' && (
        <PolicyDialog
          title="Terms of Service"
          onClose={closePolicy}
        >
          <p>
            BriefReady produces a working draft from the supplied request.
            Review every extracted quote and requirement before using the brief.
          </p>
          <p>
            Suggested rewrites, estimates, and helper notes are not confirmed
            client commitments. Confirm scope, dates, costs, and acceptance
            criteria with the relevant people before acting on them.
          </p>
        </PolicyDialog>
      )}
    </div>
  )
}

export default App
