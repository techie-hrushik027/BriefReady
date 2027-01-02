const PIPELINE_STEPS = [
  {
    title: 'Paste Messy Brief',
    description: 'Start with English or Hinglish emails, chats, or meeting notes.',
  },
  {
    title: 'Browser-Side Redaction',
    description:
      'Emails, Indian and global phone numbers, and API keys are masked locally as [REDACTED_N].',
  },
  {
    title: 'Hybrid RRF + MYCIN Check',
    description:
      'BM25 and dense retrieval find IEEE 29148 and SMART-T rules, then confidence scoring supports review.',
  },
  {
    title: 'Quote-Lock Gate',
    description:
      'Every confirmed requirement must match an exact verbatim substring of the original text.',
  },
  {
    title: 'Quote-Locked Output',
    description:
      'Review Requirements, Editable Brief, Rewrites & Client Questions, and Helpers tabs.',
  },
]

function HowItWorksSection({ isOpen, sectionRef, onClose }) {
  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
        isOpen
          ? 'grid-rows-[1fr] opacity-100'
          : 'pointer-events-none grid-rows-[0fr] opacity-0'
      }`}
    >
      <div className="min-h-0 overflow-hidden">
        <section
          id="how-it-works"
          ref={sectionRef}
          aria-labelledby="how-it-works-heading"
          className="mx-auto mb-6 max-w-6xl scroll-mt-6 px-4 sm:px-6"
        >
          <div className="rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-4 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-6 lg:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="micro-label text-canvas/70">HOW BRIEFREADY WORKS</p>
                <h2
                  id="how-it-works-heading"
                  className="mt-2 font-display text-2xl font-semibold"
                >
                  From messy request to verified brief
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-sm border border-[rgba(31,61,43,0.2)] px-3 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
              >
                Close
              </button>
            </div>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {PIPELINE_STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="min-w-0 rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-3 font-display text-base font-semibold">
                    {step.title}
                  </h3>
                  <p className="mt-2 break-words text-sm leading-relaxed text-canvas/75">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-6 border-t border-[rgba(31,61,43,0.14)] pt-5">
              <h3 className="font-display text-xl font-semibold">
                One brief, two useful views
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <article className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
                  <p className="micro-label text-canvas/70">USER VIEW</p>
                  <h4 className="mt-2 font-display text-lg font-semibold">
                    For clients and stakeholders
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-canvas/75">
                    Clients, founders, product managers, and students get a plain-English
                    summary, clear yes-or-no deliverables, and client-friendly questions.
                  </p>
                </article>
                <article className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4">
                  <p className="micro-label text-canvas/70">SYSTEM VIEW</p>
                  <h4 className="mt-2 font-display text-lg font-semibold">
                    For the delivery team
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-canvas/75">
                    Developers, designers, QA, and freelancers get FR/NFR tags,
                    Certainty Factors, IEEE 29148 rule traces, Function Points, and
                    SDLC and Make-or-Buy helpers.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default HowItWorksSection
