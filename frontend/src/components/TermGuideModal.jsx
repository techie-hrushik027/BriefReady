import { useEffect, useRef } from 'react'

const SECTIONS = [
  {
    title: 'READING THE RESULTS',
    terms: [
      {
        term: 'User View',
        description:
          'A plain-English explanation focused on goals, user actions, and client decisions. It is intended for clients, founders, product managers, and other non-technical readers.',
        example:
          '“A customer can book an appointment” describes the outcome without implementation jargon.',
      },
      {
        term: 'System View',
        description:
          'A technical explanation for people planning or building the product. It can show requirement types, constraints, testability, and sizing details.',
        example:
          '“The system shall save each confirmed booking and show its status” describes behavior a team can implement and test.',
      },
      {
        term: 'Other / Auto-detect',
        description:
          'When a role is set to Other, BriefReady chooses a view using the selected roles and the request. This changes presentation, not the source evidence.',
        example:
          'A developer reading a client request will usually see System View.',
      },
      {
        term: 'Confirmed, Unclear, and Missing',
        description:
          'Confirmed means the wording has an exact source quote and passes the checks. Unclear means the quote exists but needs interpretation or detail. Missing means a decision was not stated and should be asked of the client. “Confirmed” does not mean the client approved it.',
        example:
          '“Use a modern design” may be Unclear. A budget absent from the message is Missing.',
      },
      {
        term: 'Requirement categories',
        description:
          'Deliverable is an output to hand over. Feature is product behavior. Constraint is a limit or condition. Date is a time commitment. Responsibility identifies who will do or provide something.',
        example:
          '“Deliver an invoice report” is a Deliverable; “the client supplies product photos” is a Responsibility.',
      },
      {
        term: 'FR and NFR',
        description:
          'FR means Functional Requirement, what the product does. NFR means Non-Functional Requirement, a quality or constraint on how well it works.',
        example:
          'FR: users can sign in. NFR: sign-in completes within two seconds.',
      },
      {
        term: 'Exact quote',
        description:
          'The verbatim part of the submitted message that supports an extracted item. BriefReady uses it as evidence instead of treating a paraphrase as client wording.',
        example:
          'If the message says “send a weekly report,” that wording is shown as the quote.',
      },
      {
        term: 'Statement / requirement',
        description:
          'For a Confirmed item, BriefReady uses the same verbatim source wording as both the statement and its evidence. A question remains Unclear instead of being rewritten as an agreed requirement.',
        example:
          '“Users can reset passwords” can be both the extracted statement and the requirement wording.',
      },
      {
        term: 'Certainty Factor / CF',
        description:
          'The system’s confidence that its interpretation is supported by the wording and checks. It is not a probability and is not the client’s confirmation. Positive values mean stronger support, values near zero mean uncertainty, and negative values mean weak or conflicting support. Review scores below +0.50 with a person.',
        example:
          '+0.80 means the wording is well supported. +0.20 means clarify it before relying on it.',
      },
      {
        term: 'P0, P1, and P2',
        description:
          'Priority for resolving a Missing decision: P0 is a blocker, P1 is important, and P2 is a nice-to-have. Priority helps order follow-up; it does not decide the answer.',
        example:
          'A launch-critical payment decision may be P0; choosing a footer color may be P2.',
      },
      {
        term: 'Question group',
        description:
          'A topic used to organize client follow-up questions: Budget, Timeline, Compliance, Hosting, or Ownership.',
        example:
          '“Where should the app be hosted?” belongs under Hosting.',
      },
      {
        term: 'TBC / To be confirmed',
        description:
          'A project decision or field that is not settled by the message. It stays open until a person with authority confirms it.',
        example:
          'If no launch date was stated, the date remains To be confirmed.',
      },
      {
        term: 'Quote highlights',
        description:
          'Green marks text that passed Quote-Lock as Confirmed. Amber marks wording that needs clarification or could not be verified.',
        example:
          'A green phrase is supported by the source; an amber phrase still needs review.',
      },
    ],
  },
  {
    title: 'QUALITY CHECKS AND QUOTE-LOCK',
    terms: [
      {
        term: 'Quote-Lock',
        description:
          'The backend checks that a confirmed item’s quote matches a substring of the submitted text, ignoring capitalization and surrounding whitespace. A quote that does not match is downgraded and cannot remain Confirmed.',
        example:
          '“weekly report” matches those exact words; “monthly report” does not.',
      },
      {
        term: 'SMART-T',
        description:
          'A review for Specific, Measurable and Testable, Achievable and Relevant, and Time-bound wording. A requirement does not need every detail if the source does not provide it; missing details should be asked, not invented.',
        example:
          'Replace “fast” with an agreed response time that can be tested.',
      },
      {
        term: 'Bad requirement patterns',
        description:
          'Ambiguous has multiple meanings. Missing omits a needed decision or acceptance condition. Incomplete lacks necessary detail. Conflicting disagrees with another statement. Unverifiable cannot be checked objectively.',
        example:
          '“Make it simple” is ambiguous until the expected user actions or limits are specified.',
      },
      {
        term: 'IEEE 29148 syntax checks',
        description:
          'The checks favor one behavior per statement, describe what should happen and when rather than prematurely dictating how, and keep outcomes verifiable.',
        example:
          'State what happens after a successful sign-in, not which framework must implement it.',
      },
      {
        term: 'Triggered rules and reasoning trace',
        description:
          'Technical details show which checks were applied and the system’s short explanation. Rule IDs are internal labels, not extra client requirements.',
        example:
          'VAGUE_FAST points to the word “fast” and a need for a measurable time target.',
      },
      {
        term: 'Suggested - not fact',
        description:
          'A proposed rewrite to help clarify wording. It is not a quote, requirement, or client commitment until a person confirms it.',
        example:
          'A rewrite may suggest a measurable response time, but the client must choose the target.',
      },
    ],
  },
  {
    title: 'PRIVACY AND REDACTION',
    terms: [
      {
        term: 'Client-side redaction',
        description:
          'Before analysis, the browser masks detected email addresses, phone numbers, and common API keys or tokens. Contact details can identify a person; API tokens can grant access to accounts or services. Redaction reduces exposure but may not detect every sensitive value.',
        example:
          'An email, phone number, sk- token, Google AIza key, GitHub ghp_ token, or Bearer credential can be replaced with [REDACTED_1].',
      },
      {
        term: '[REDACTED_n] placeholders',
        description:
          'The numbered placeholder is sent instead of the detected value. The original-to-placeholder map stays in browser memory, is not sent to the API, and is used to restore text locally for display. It is cleared when the page state is reset or discarded.',
        example:
          '[REDACTED_1] in the redacted request can be restored to the original value only in this browser session.',
      },
      {
        term: 'Zero-retention scope',
        description:
          'BriefReady does not save a server-side session or database record. The analysis provider still receives the redacted request and may process it under its own terms, so avoid sending secrets and review the provider’s privacy terms.',
        example:
          'A masked phone number is not sent by BriefReady, but redaction is not a promise about the provider’s own processing.',
      },
    ],
  },
  {
    title: 'HELPERS AND ESTIMATES',
    terms: [
      {
        term: 'SDLC model',
        description:
          'SDLC means Software Development Life Cycle. The suggested model describes a way to plan and deliver work, such as Agile iterations, Prototyping, Incremental delivery, or Waterfall.',
        example:
          'Prototyping can help check an uncertain booking flow before committing to a full build.',
      },
      {
        term: 'Make-or-Buy',
        description:
          'A decision aid for building a component in-house or using a third-party product. It compares strategic value, cost, schedule, skills, capacity, quality/security, and vendor trust. Its recommendation is guidance, not a commitment.',
        example:
          'Login and payment are separate components and should be evaluated separately.',
      },
      {
        term: 'Function Points / FP',
        description:
          'A way to estimate software size from user-visible inputs, outputs, inquiries, and data. FP is a sizing aid, not a quote or guaranteed effort estimate.',
        example:
          'A user entering a booking is an input; viewing a booking is an inquiry.',
      },
      {
        term: 'EI, EO, EQ, ILF, and EIF',
        description:
          'EI is External Input, data entering the system. EO is External Output, processed data leaving it. EQ is External Inquiry, a request to retrieve data. ILF is Internal Logical File, data the product maintains. EIF is External Interface File, data the product reads but another system maintains.',
        example:
          'Saving a profile can be EI and ILF; reading an external payment status can involve an EIF.',
      },
      {
        term: 'UFP, GSC, and CAF',
        description:
          'UFP is Unadjusted Function Points, the weighted count before adjustment. GSC means General System Characteristics, fourteen factors scored from 0 to 5. CAF is the adjustment factor: 0.65 + (0.01 × the sum of those scores). Final FP = UFP × CAF.',
        example:
          'With UFP 10 and GSC total 20, CAF is 0.85 and the adjusted result is 8.5 FP.',
      },
      {
        term: 'Automatic FP estimate',
        description:
          'A rough browser-side estimate inferred from confirmed functional statements. It assumes Average complexity and GSC scores of zero until someone reviews them. Check the counts before using them for planning.',
        example:
          'A statement mentioning a search may be estimated as an inquiry; a person should verify that classification.',
      },
      {
        term: 'Additional model suggestion',
        description:
          'A separate AI-generated complexity/UFP suggestion and starter-tool list. It does not feed into the browser’s displayed Function Point calculation and must be reviewed independently.',
        example:
          'The automatic calculation can show 12 FP while this separate suggestion estimates 10 UFP; neither is a cost quote.',
      },
      {
        term: 'Make-or-Buy decision path',
        description:
          'The wizard records Yes/No answers, counts which factors favor Make or Buy, and shows its reasoning. An executive can override the computed result; the override is labeled separately.',
        example:
          '“Not core to the team, vendor meets security and schedule” explains why Buy may be favored.',
      },
      {
        term: 'Complexity weights',
        description:
          'Each Function Point count is multiplied by its Low, Average, or High weight. EI uses 3/4/6; EO 4/5/7; EQ 3/4/6; ILF 7/10/15; EIF 5/7/10.',
        example:
          'Two Average external outputs contribute 2 × 5 = 10 UFP.',
      },
      {
        term: 'Executive override',
        description:
          'An authorized person can manually change a Make-or-Buy result. The interface labels this as an override and keeps the computed recommendation visible.',
        example:
          'The wizard may recommend Buy while an executive records a final Make decision.',
      },
      {
        term: 'Starter tools',
        description:
          'Optional tools suggested as a starting point for discussion. They are not required technologies or approved purchases.',
        example:
          'A suggested database or framework must still be checked against project needs.',
      },
    ],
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
      className="m-auto max-h-[88vh] w-[min(94vw,60rem)] max-w-none overflow-y-auto rounded-md border border-[#D6C6A8] bg-sand p-0 text-canvas backdrop:bg-canvas/85"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#D6C6A8] bg-sand px-3 py-3 sm:px-5 sm:py-4">
        <div>
          <p className="micro-label text-canvas/70">PLAIN-LANGUAGE GLOSSARY</p>
          <h2
            id="term-guide-heading"
            className="term-guide-heading mt-2 font-display text-2xl font-semibold"
          >
            TERM GUIDE
          </h2>
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="relative z-10 cursor-pointer rounded-sm border border-[#D6C6A8] px-4 py-2 text-sm font-semibold text-canvas hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        >
          Close
        </button>
      </div>
      <div className="space-y-4 px-3 py-3 sm:px-5 sm:py-4">
        <p className="term-guide-copy text-base leading-relaxed text-canvas/85">
          Use this guide to understand the labels in each tab. Estimates and
          suggested wording are aids for review, not client approval.
        </p>
        {SECTIONS.map(({ title, terms }) => (
          <details
            key={title}
            className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] p-3 sm:p-4"
          >
            <summary className="term-guide-heading cursor-pointer font-display text-lg font-semibold text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              {title}
            </summary>
            <dl className="mt-4 space-y-4">
              {terms.map(({ term, description, example }) => (
                <div
                  key={term}
                  className="border-t border-[rgba(31,61,43,0.14)] pt-4"
                >
                  <dt className="term-guide-heading text-sm font-bold uppercase tracking-[0.08em] text-canvas">
                    {term}
                  </dt>
                  <dd className="term-guide-copy mt-2 text-base leading-relaxed text-canvas/85">
                    {description}
                  </dd>
                  <dd className="term-guide-copy mt-2 text-sm leading-relaxed text-canvas/75">
                    <span className="font-semibold">Example:</span> {example}
                  </dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>
    </dialog>
  )
}

export default TermGuideModal
