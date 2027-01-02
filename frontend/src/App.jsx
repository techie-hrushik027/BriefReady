import { useCallback, useEffect, useRef, useState } from 'react'
import HowItWorksSection from './components/HowItWorksSection.jsx'
import HeroParticles from './components/HeroParticles.jsx'
import OriginalRequestPanel from './components/OriginalRequestPanel.jsx'
import RequestForm from './components/RequestForm.jsx'
import ResultsWorkspace from './components/ResultsWorkspace.jsx'
import { analyzeBrief } from './utils/api.js'
import { redactSensitiveText, unmaskPayload } from './utils/redact.js'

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
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose()
        }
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

function App() {
  const [rawText, setRawText] = useState('')
  const [sentBy, setSentBy] = useState('Client')
  const [readBy, setReadBy] = useState('Developer')
  const [redaction, setRedaction] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [currentView, setCurrentView] = useState('brief')
  const [activePolicy, setActivePolicy] = useState(null)
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false)
  const [isWorkspaceRevealed, setIsWorkspaceRevealed] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  const [hasScrolled, setHasScrolled] = useState(false)
  const [isScrollCueVisible, setIsScrollCueVisible] = useState(true)
  const [actionProgress, setActionProgress] = useState({
    active: false,
    sequence: 0,
  })
  const actionProgressTimeoutRef = useRef(null)
  const howItWorksRef = useRef(null)
  const workspaceRef = useRef(null)
  const lastScrollYRef = useRef(0)
  const closePolicy = useCallback(() => setActivePolicy(null), [])
  const triggerActionProgress = useCallback(() => {
    window.clearTimeout(actionProgressTimeoutRef.current)
    setActionProgress((current) => ({
      active: true,
      sequence: current.sequence + 1,
    }))
    actionProgressTimeoutRef.current = window.setTimeout(() => {
      setActionProgress((current) => ({ ...current, active: false }))
    }, 320)
  }, [])

  useEffect(
    () => () => window.clearTimeout(actionProgressTimeoutRef.current),
    [],
  )

  useEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace) {
      return undefined
    }
    if (!('IntersectionObserver' in window)) {
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsWorkspaceRevealed(true)
        observer.unobserve(workspace)
      }
    }, { threshold: 0.06 })
    observer.observe(workspace)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const updateScrollChrome = () => {
      const scrollY = window.scrollY
      const scrolled = scrollY > 12
      const showCue = scrollY <= 80
      setHasScrolled((current) => current === scrolled ? current : scrolled)
      setIsScrollCueVisible((current) => current === showCue ? current : showCue)
    }

    window.addEventListener('scroll', updateScrollChrome, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollChrome)
  }, [])

  useEffect(() => {
    if (!isHowItWorksOpen) {
      lastScrollYRef.current = window.scrollY
      return undefined
    }

    const handleScroll = () => {
      const currentScrollY = window.scrollY
      const isScrollingDown = currentScrollY > lastScrollYRef.current
      lastScrollYRef.current = currentScrollY

      if (
        isScrollingDown &&
        howItWorksRef.current?.getBoundingClientRect().bottom <= 0
      ) {
        setIsHowItWorksOpen(false)
      }
    }

    lastScrollYRef.current = window.scrollY
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isHowItWorksOpen])

  useEffect(() => {
    if (isHowItWorksOpen) {
      howItWorksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [isHowItWorksOpen])

  async function handleAnalyze(event) {
    event.preventDefault()
    triggerActionProgress()
    setIsHowItWorksOpen(false)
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
      setAnalysis(unmaskPayload(response, result.redactionMap))
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The brief could not be analyzed. Please try again.',
      )
    } finally {
      setIsLoading(false)
      setCurrentView('results')
    }
  }

  function handleReset() {
    setRawText('')
    setSentBy('Client')
    setReadBy('Developer')
    setRedaction(null)
    setAnalysis(null)
    setError('')
    setCurrentView('brief')
  }

  function toggleHowItWorks() {
    triggerActionProgress()
    setIsHowItWorksOpen((isOpen) => !isOpen)
  }

  function closeHowItWorks() {
    triggerActionProgress()
    setIsHowItWorksOpen(false)
  }

  function scrollToBriefInput() {
    const input = document.getElementById('raw-request')
    const target = input || document.getElementById('workspace')
    if (!target) return

    target.scrollIntoView({ behavior: 'smooth', block: input ? 'center' : 'start' })
    if (!input) return

    let fallbackTimer = 0
    const focusInput = () => {
      window.clearTimeout(fallbackTimer)
      input.focus({ preventScroll: true })
      window.removeEventListener('scrollend', focusInput)
    }
    window.addEventListener('scrollend', focusInput, { once: true })
    fallbackTimer = window.setTimeout(focusInput, 900)
  }

  return (
    <div className="relative isolate z-[1] min-h-screen bg-transparent text-sand">
      <div
        aria-hidden="true"
        className="global-ambient-backdrop pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden"
      >
        <span className="hero-aurora-ribbon hero-aurora-ribbon-purple" />
        <span className="hero-aurora-ribbon hero-aurora-ribbon-mint" />
        <span className="hero-aurora-ribbon hero-aurora-ribbon-indigo" />
        <HeroParticles />
      </div>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[100] h-1 w-full overflow-hidden transition-opacity duration-100 ${
          actionProgress.active ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          key={actionProgress.sequence}
          className={`action-progress-fill h-full w-[32%] bg-[#8B5CF6] ${
            actionProgress.active ? 'action-progress-running' : ''
          }`}
        />
      </div>
      <div className="relative z-[1]">
      <header
        className={`sticky top-0 z-10 border-b border-divider transition-colors ${
          hasScrolled ? 'bg-canvas/45 backdrop-blur-xl' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="size-11 shrink-0"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="2" y="2" width="44" height="44" rx="12" fill="#E8DCC4" />
              <path
                d="M10 16h7v6h-4v5h-3v-5h4v-3h-4v-3Zm12 0h7v6h-4v5h-3v-5h4v-3h-4v-3Z"
                fill="#1F3D2B"
              />
              <path
                d="M29 28v-2.5a5 5 0 0 1 10 0V28"
                stroke="#1F3D2B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <rect x="27" y="27" width="14" height="12" rx="3" fill="#8B5CF6" />
              <circle cx="34" cy="32" r="1.5" fill="#E8DCC4" />
              <path d="M34 33.5v2" stroke="#E8DCC4" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <div>
              <p className="hero-display text-lg text-sand sm:text-xl">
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
              aria-expanded={isHowItWorksOpen}
              aria-controls="how-it-works"
              onClick={(event) => {
                event.preventDefault()
                toggleHowItWorks()
              }}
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
        className="landing-hero relative z-[1] mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-6xl flex-col items-center px-4 pb-3 pt-8 text-center sm:px-6 sm:pt-10"
      >
        <div className="relative z-[2] flex w-full flex-1 flex-col items-center justify-center pb-8">
          <p className="hero-ui text-[11px] font-semibold uppercase tracking-[0.14em] text-sand-muted">
            Quote-Locked <span aria-hidden="true">·</span> Client-Side Redaction{' '}
            <span aria-hidden="true">·</span> Zero Retention
          </p>
          <h1
            id="hero-heading"
            className="hero-headline mx-auto mt-5 max-w-4xl text-balance text-4xl leading-[1.12] text-sand sm:text-5xl lg:text-[3.25rem]"
          >
            <span className="block">Turn messy requests</span>
            <span className="mt-1 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2">
              Into quote-locked briefs.
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4 shrink-0 sm:size-5"
                fill="#8B5CF6"
              >
                <path d="M12 1.5 14.55 9.45 22.5 12l-7.95 2.55L12 22.5l-2.55-7.95L1.5 12l7.95-2.55L12 1.5Z" />
              </svg>
            </span>
          </h1>
          <p className="hero-ui mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#D4CEC3] sm:text-lg">
            BriefReady turns informal client requests into quote-locked briefs
            without storing session data.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#workspace"
              onClick={(event) => {
                event.preventDefault()
                setIsHowItWorksOpen(false)
                scrollToBriefInput()
              }}
              className="hero-ui rounded-full bg-accent px-6 py-3 text-sm font-medium text-canvas shadow-[0_8px_22px_-10px_rgba(139,92,246,0.8)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 hover:bg-accent-hover hover:text-white"
            >
              Start analyzing
            </a>
            <a
              href="#how-it-works"
              aria-expanded={isHowItWorksOpen}
              aria-controls="how-it-works"
              onClick={(event) => {
                event.preventDefault()
                toggleHowItWorks()
              }}
              className="hero-ui rounded-full border border-sand/25 bg-sand/10 px-6 py-3 text-sm font-medium text-sand backdrop-blur-sm transition-colors hover:border-sand/45 hover:bg-sand/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
            >
              How it works
            </a>
          </div>
        </div>

        <div className="hero-ui relative z-[2] grid w-full gap-3 text-left sm:grid-cols-3 sm:gap-4">
          <article className="rounded-xl border border-[#D9CBAF] bg-sand p-4 text-canvas shadow-[0_12px_32px_rgba(0,0,0,0.22)] sm:p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="#8B5CF6">
                <path d="M12 1.5 14.55 9.45 22.5 12l-7.95 2.55L12 22.5l-2.55-7.95L1.5 12l7.95-2.55L12 1.5Z" />
              </svg>
              Zero Assumptions
            </p>
            <p className="mt-2 text-sm leading-relaxed text-canvas/75">
              Masks emails, phones and API keys in your browser before analysis. Zero database, zero session storage.
            </p>
          </article>
          <article className="rounded-xl border border-[#D9CBAF] bg-sand p-4 text-canvas shadow-[0_12px_32px_rgba(0,0,0,0.22)] sm:p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="#8B5CF6">
                <path d="M12 1.5 14.55 9.45 22.5 12l-7.95 2.55L12 22.5l-2.55-7.95L1.5 12l7.95-2.55L12 1.5Z" />
              </svg>
              Quote-Lock Verified
            </p>
            <p className="mt-2 text-sm leading-relaxed text-canvas/75">
              Every Confirmed requirement is locked to an exact verbatim quote from the original message.
            </p>
          </article>
          <article className="rounded-xl border border-[#D9CBAF] bg-sand p-4 text-canvas shadow-[0_12px_32px_rgba(0,0,0,0.22)] sm:p-5">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="#8B5CF6">
                <path d="M12 1.5 14.55 9.45 22.5 12l-7.95 2.55L12 22.5l-2.55-7.95L1.5 12l7.95-2.55L12 1.5Z" />
              </svg>
              Ready to Build
            </p>
            <p className="mt-2 text-sm leading-relaxed text-canvas/75">
              Generates an Editable Brief, P0/P1/P2 questions, SDLC advice, Make-or-Buy, and IFPUG FP sizing.
            </p>
          </article>
        </div>
        <a
          href="#raw-request"
          onClick={(event) => {
            event.preventDefault()
            setIsHowItWorksOpen(false)
            scrollToBriefInput()
          }}
          className={`hero-scroll-cue hero-ui relative z-[2] mt-4 flex flex-col items-center gap-1 text-[12px] tracking-[0.08em] text-sand/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
            isScrollCueVisible ? 'is-visible' : 'is-hidden'
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 28 30"
            className="size-5"
            fill="none"
          >
            <path d="M6 4c8 0 12 4 12 11v6m0 0-4-4m4 4 4-4" stroke="#E8DCC4" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="2 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Scroll to analyze</span>
        </a>
      </section>

      <HowItWorksSection
        isOpen={isHowItWorksOpen}
        sectionRef={howItWorksRef}
        onClose={closeHowItWorks}
      />

      <main
        ref={workspaceRef}
        id="workspace"
        className={`workspace-reveal relative z-[1] mx-auto max-w-6xl scroll-mt-6 space-y-6 px-4 pb-14 sm:px-6 ${
          isWorkspaceRevealed ? 'is-visible' : ''
        }`}
      >
        {currentView === 'brief' ? (
          <section
            aria-label="Project brief"
            className="analysis-result-card mx-auto w-full max-w-5xl space-y-6"
          >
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
              onMajorAction={triggerActionProgress}
            />
            {analysis && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setCurrentView('results')}
                  className="cursor-pointer rounded-sm bg-accent px-6 py-4 text-base font-semibold text-white hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                >
                  Results Workspace
                </button>
              </div>
            )}
          </section>
        ) : (
          <section
            aria-label="Results workspace view"
            className="analysis-result-card space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setCurrentView('brief')}
                className="cursor-pointer rounded-sm border border-sand-border px-4 py-4 text-sm font-semibold text-sand hover:bg-sand/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              >
                ← Back to Project Brief
              </button>
              <p className="micro-label text-sand-muted">
                {analysis ? 'Verified analysis' : 'Analysis status'}
              </p>
            </div>
            <OriginalRequestPanel
              originalText={rawText}
              redactedText={redaction?.redactedText ?? ''}
              redactionMap={redaction?.redactionMap}
              confirmed={analysis?.confirmed}
              unclear={analysis?.unclear}
              redactionCount={redaction?.count ?? 0}
              downgradedCount={
                analysis?.unclear?.filter((item) =>
                  item.triggered_rules?.includes('QUOTE_LOCK_GATE'),
                ).length ?? 0
              }
            />
            <ResultsWorkspace
              data={analysis}
              isLoading={isLoading}
              error={error}
              onMajorAction={triggerActionProgress}
            />
          </section>
        )}
      </main>

      <footer className="relative z-[1] border-t border-divider bg-transparent">
        <nav
          aria-label="Legal and contact"
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 text-sm text-sand-muted sm:px-6"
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
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setActivePolicy('contact')}
            className="underline decoration-sand-muted/50 underline-offset-4 transition-colors hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
          >
            Contact
          </button>
          <p className="basis-full pt-2 text-xs text-sand-muted/80 sm:ml-auto sm:basis-auto sm:pt-0">
            © 2027 Hrushikesh Kapre | BriefReady by Novice Crew. All rights reserved.
          </p>
        </nav>
      </footer>
      </div>

      {activePolicy === 'privacy' && (
        <PolicyDialog
          title="Privacy Policy"
          onClose={closePolicy}
        >
          <p>
            BriefReady uses a stateless session with no database or localStorage.
            Regex-based redaction masks detected emails, phone numbers, and API
            keys in your browser before analysis. The original-to-placeholder
            map stays in browser memory for local unmasking.
          </p>
          <p>
            The redacted request and selected roles are sent to the configured
            analysis service. Review the configured provider terms before
            submitting confidential information.
          </p>
        </PolicyDialog>
      )}

      {activePolicy === 'terms' && (
        <PolicyDialog
          title="Terms of Service"
          onClose={closePolicy}
        >
          <p>
            BriefReady is a hackathon prototype that produces a working draft
            from the supplied request. A person must review every extracted
            quote and requirement before using the brief for project scoping or
            billing.
          </p>
          <p>
            AI rewrites are labeled "Suggested - not fact" and are not confirmed
            client commitments. Confirm scope, dates, costs, and acceptance
            criteria with the relevant people before acting on them.
          </p>
        </PolicyDialog>
      )}

      {activePolicy === 'contact' && (
        <PolicyDialog title="Contact BriefReady" onClose={closePolicy}>
          <p>
            BriefReady by Team Novice Crew. For this hackathon demo, contact
            the team at{' '}
            <a
              href="mailto:kaprehrushikeshwork@gmail.com"
              className="font-semibold text-canvas underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              kaprehrushikeshwork@gmail.com
            </a>
            .
          </p>
        </PolicyDialog>
      )}
    </div>
  )
}

export default App
