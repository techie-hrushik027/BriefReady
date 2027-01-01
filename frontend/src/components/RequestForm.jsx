import { useRef } from 'react'

const SAMPLE_BRIEF = `Hi Maya,

We need a simple, modern website for our neighborhood bakery. People should be able to browse the menu, see opening hours, and send a catering request. It should work well on phones and feel fast. Could we have a first version ready around March 15? I can send the final menu and photos next week.

Our budget is about $4,000, but I need to confirm that with my co-founder. We have not picked a hosting provider yet. Please call me at +91 98765 43210 or email priya.shah@example.com if you have questions.

Thanks,
Priya`

const SENT_BY_OPTIONS = ['Client', 'Product Manager', 'Founder', 'Other']
const READ_BY_OPTIONS = ['Developer', 'Tech Lead', 'Designer', 'Agency', 'Other']

function SelectField({ id, label, value, options, onChange, disabled }) {
  return (
    <label className="block space-y-1.5" htmlFor={id}>
      <span className="text-sm font-medium text-sand">{label}</span>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-sm border border-sand-border bg-surface-recessed px-3 py-2.5 text-sm text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-surface-recessed text-sand">
            {option}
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
  isAnalyzing = false,
}) {
  const submitGuard = useRef(false)
  const loading = isLoading ?? isAnalyzing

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
      className="rounded-md border border-divider bg-canvas p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-sand-muted">
            New brief
          </p>
          <h2 className="mt-1.5 text-lg font-semibold text-sand">
            Paste a project request
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setRawText(SAMPLE_BRIEF)}
          disabled={loading}
          className="rounded-sm border border-sand-border px-3 py-2 text-xs font-medium text-sand-muted transition-colors hover:border-sand hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        >
          Load sample brief
        </button>
      </div>

      <label className="mt-4 block space-y-1.5" htmlFor="raw-request">
        <span className="text-sm font-medium text-sand">Client message</span>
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
          className="w-full resize-y rounded-sm border border-sand-border bg-surface-recessed px-3 py-2.5 text-sm leading-6 text-sand placeholder:text-sand-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        />
      </label>

      <div className="mt-1 flex justify-end">
        <span
          id="request-character-count"
          aria-live="polite"
          className="text-xs tabular-nums text-sand-muted"
        >
          {rawText.length} / 12000
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <SelectField
          id="sent-by"
          label="Sent by"
          value={sentBy}
          options={SENT_BY_OPTIONS}
          onChange={setSentBy}
          disabled={loading}
        />
        <SelectField
          id="read-by"
          label="Read by"
          value={readBy}
          options={READ_BY_OPTIONS}
          onChange={setReadBy}
          disabled={loading}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="submit"
          disabled={loading || !rawText.trim()}
          aria-busy={loading}
          className="min-h-10 rounded-sm bg-accent px-4 py-2 text-sm font-bold text-black transition-colors hover:bg-accent-hover hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-divider disabled:text-sand"
        >
          {loading ? 'Analyzing...' : 'Analyze Brief'}
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={loading}
          className="min-h-10 rounded-sm border border-sand-border px-4 py-2 text-sm font-medium text-sand-muted transition-colors hover:border-sand hover:text-sand focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
        >
          Reset
        </button>
      </div>

      <p className="mt-4 border-t border-divider pt-3 text-xs leading-5 text-sand-muted">
        Sensitive details are redacted in your browser before sending. The
        server stores no session data.
      </p>
    </form>
  )
}

export default RequestForm
