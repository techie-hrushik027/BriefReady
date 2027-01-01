import { useRef } from 'react'

const SAMPLE_BRIEF = `Hi Maya,

We need a simple, modern website for our neighborhood bakery. People should be able to browse the menu, see opening hours, and send a catering request. It should work well on phones and feel fast. Could we have a first version ready around March 15? I can send the final menu and photos next week.

Our budget is about $4,000, but I need to confirm that with my co-founder. We have not picked a hosting provider yet. Please call me at +91 98765 43210 or email priya.shah@example.com if you have questions.

Thanks,
Priya`

const ROLE_OPTIONS = [
  { label: 'Client', value: 'Client' },
  { label: 'Founder / Stakeholder', value: 'Founder / Stakeholder' },
  { label: 'Product Manager', value: 'Product Manager' },
  { label: 'Developer', value: 'Developer' },
  { label: 'Freelancer / Agency Lead', value: 'Freelancer / Agency Lead' },
  { label: 'Designer', value: 'Designer' },
  { label: 'QA / Tester', value: 'QA / Tester' },
  { label: 'Student / Teammate', value: 'Student / Teammate' },
  { label: 'Other (auto-detect)', value: 'Other' },
]

function SelectField({ id, label, value, options, onChange, disabled }) {
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <span className="text-sm font-medium text-canvas">{label}</span>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-sm border border-[#D6C6A8] bg-[#F5EFE2] px-3 py-2.5 text-sm text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
            className="bg-[#F5EFE2] text-canvas"
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function RequestForm({
  rawText,
  setRawText,
  sentBy,
  setSentBy,
  readBy,
  setReadBy,
  onSubmit,
  onReset,
  isLoading,
}) {
  const submitGuard = useRef(false)
  const loading = Boolean(isLoading)

  function handleSubmit(event) {
    if (loading || submitGuard.current) {
      event.preventDefault()
      return
    }

    submitGuard.current = true
    try {
      Promise.resolve(onSubmit(event)).then(
        () => {
          submitGuard.current = false
        },
        () => {
          submitGuard.current = false
        },
      )
    } catch (error) {
      submitGuard.current = false
      throw error
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[rgba(232,220,196,0.45)] bg-sand p-4 text-canvas shadow-[0_18px_40px_-18px_rgba(10,22,15,0.55)] sm:p-6 lg:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-canvas/75">
            New brief
          </p>
          <h2 className="mt-1.5 font-display text-lg font-semibold">
            Paste a project request
          </h2>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-canvas/75">
          Non-technical roles default to User View. Technical roles default to
          System View.
        </p>
        <button
          type="button"
          onClick={() => setRawText(SAMPLE_BRIEF)}
          disabled={loading}
          className="rounded-sm border border-[#D6C6A8] px-3 py-2 text-xs font-medium text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        >
          Load sample brief
        </button>
      </div>

      <label className="mt-4 block space-y-1.5" htmlFor="raw-request">
        <span className="text-sm font-medium text-canvas">Client message</span>
        <textarea
          id="raw-request"
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          placeholder="Paste an email, message, or meeting note..."
          rows={9}
          maxLength={12000}
          required
          disabled={loading}
          aria-describedby="request-character-count"
          className="w-full resize-y rounded-sm border border-[#D6C6A8] bg-[#F5EFE2] px-3 py-2.5 text-sm leading-relaxed text-canvas placeholder:text-canvas/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        />
      </label>

      <div className="mt-1 flex justify-end">
        <span
          id="request-character-count"
          aria-live="polite"
          className="font-mono text-xs tabular-nums text-canvas/75"
        >
          {rawText.length} / 12000
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <SelectField
          id="sent-by"
          label="Sent by"
          value={sentBy}
          options={ROLE_OPTIONS}
          onChange={setSentBy}
          disabled={loading}
        />
        <SelectField
          id="read-by"
          label="Read by"
          value={readBy}
          options={ROLE_OPTIONS}
          onChange={setReadBy}
          disabled={loading}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="submit"
          disabled={loading || !rawText.trim()}
          aria-busy={loading}
          className="min-h-11 rounded-sm bg-accent px-4 py-2 text-xl font-bold text-white transition-colors hover:bg-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-75"
        >
          {loading ? 'Analyzing...' : 'Analyze Brief'}
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={loading}
          className="min-h-10 rounded-sm border border-[#D6C6A8] px-4 py-2 text-sm font-medium text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        >
          Reset
        </button>
      </div>

      <p className="mt-4 border-t border-[rgba(31,61,43,0.14)] pt-3 text-xs leading-relaxed text-canvas/80">
        Sensitive details are redacted in your browser before sending. The
        server stores no session data.
      </p>
    </form>
  )
}

export default RequestForm
