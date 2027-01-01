import { useEffect, useRef } from 'react'

const TERMS = [
  {
    term: 'FR and NFR',
    description:
      'FR describes a feature the product does. NFR describes a quality or constraint, such as speed or security.',
    example: 'FR: A user can download an invoice. NFR: The download completes within two seconds.',
  },
  {
    term: 'Quote-Lock',
    description:
      'A confirmed requirement must include wording found exactly in the original message.',
    example: 'If the request says "send a weekly report", that exact phrase must be present in its evidence.',
  },
  {
    term: 'Certainty Factor / CF',
    description:
      'A score from -1.0 to +1.0 showing how clearly the system supports a statement; scores below 0.5 need clarification.',
    example: 'A score of 0.80 is clear, while 0.40 should be checked with the client.',
  },
  {
    term: 'P0, P1, and P2',
    description:
      'Priority labels show how soon a missing decision should be resolved: blocker, important, or nice-to-have.',
    example: 'Confirming a payment method before launch may be P0; choosing a footer color may be P2.',
  },
  {
    term: 'Function Points (FP)',
    description:
      'A size estimate based on inputs, outputs, inquiries, and data files, adjusted for system characteristics.',
    example: 'Two low-complexity external inputs count as 6 unadjusted function points.',
  },
  {
    term: 'SDLC Model',
    description:
      'A way to organize how a team plans, builds, tests, and improves the project.',
    example: 'A prototype can help validate an uncertain booking flow before full development.',
  },
  {
    term: 'Make vs Buy',
    description:
      'A comparison of building a component internally or using a third-party product.',
    example: 'A team may buy a payment service rather than build payment processing itself.',
  },
  {
    term: 'Client-Side Redaction',
    description:
      'The browser masks common personal details and tokens before sending the request for analysis.',
    example: 'An email may be replaced with a temporary [REDACTED_1] tag before the request leaves the browser.',
  },
]

function TermGuideModal({ onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  function handleBackdropClick(event) {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }
    const bounds = dialog.getBoundingClientRect()
    const outside =
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    if (outside) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="term-guide-heading"
      aria-modal="true"
      onClick={handleBackdropClick}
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
      className="m-auto max-h-[85vh] w-[min(92vw,48rem)] max-w-none overflow-y-auto rounded-md border border-[#D6C6A8] bg-sand p-0 text-canvas backdrop:bg-canvas/85"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#D6C6A8] px-4 py-4 sm:px-6">
        <div>
          <p className="micro-label text-canvas/70">Plain-language glossary</p>
          <h2
            id="term-guide-heading"
            className="mt-2 font-display text-xl font-semibold"
          >
            Term Guide
          </h2>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="relative z-10 cursor-pointer rounded-sm border border-[#D6C6A8] px-4 py-2 text-sm font-medium text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        >
          Close
        </button>
      </div>
      <dl className="space-y-4 px-4 py-4 sm:px-6 sm:py-6">
        {TERMS.map(({ term, description, example }) => (
          <div
            key={term}
            className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-4"
          >
            <dt className="font-display text-base font-semibold text-canvas">
              {term}
            </dt>
            <dd className="mt-2 text-base leading-relaxed text-canvas/85">
              {description}
            </dd>
            <dd className="mt-2 text-sm leading-relaxed text-canvas/75">
              <span className="font-semibold">Example:</span> {example}
            </dd>
          </div>
        ))}
      </dl>
    </dialog>
  )
}

export default TermGuideModal
