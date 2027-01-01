const SAMPLE_BRIEF = `Hi Maya,

We need a simple, modern website for our neighborhood bakery. People should be able to browse the menu, see opening hours, and send a catering request. It should work well on phones and feel fast. Could we have a first version ready around March 15? I can send the final menu and photos next week.

Our budget is about $4,000, but I need to confirm that with my co-founder. We have not picked a hosting provider yet. Please call me at +91 98765 43210 or email priya.shah@example.com if you have questions.

Thanks,
Priya`

const SENT_BY_OPTIONS = [
  'Client',
  'Product Manager',
  'Founder',
  'Other',
]
const READ_BY_OPTIONS = [
  'Developer',
  'Tech Lead',
  'Designer',
  'Agency',
  'Other',
]

function SelectField({ id, label, value, options, onChange }) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      <span className="text-sm font-medium text-slate-300">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-3 text-sm text-slate-100 outline-none transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
      >
        {options.map((option) => (
          <option key={option} value={option}>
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
  isAnalyzing,
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-white/10 bg-slate-900/50 p-5 shadow-2xl shadow-black/10 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200/70">
            New brief
          </p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
            Paste a project request
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setRawText(SAMPLE_BRIEF)}
          disabled={isAnalyzing}
          className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-300/30 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Load sample brief
        </button>
      </div>

      <label className="mt-5 block space-y-2" htmlFor="raw-request">
        <span className="text-sm font-medium text-slate-300">
          Client message
        </span>
        <textarea
          id="raw-request"
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          placeholder="Paste an email, message, or meeting note..."
          rows={9}
          required
          disabled={isAnalyzing}
          className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-600 transition focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10 disabled:opacity-60"
        />
      </label>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <SelectField
          id="sent-by"
          label="Sent by"
          value={sentBy}
          options={SENT_BY_OPTIONS}
          onChange={setSentBy}
        />
        <SelectField
          id="read-by"
          label="Read by"
          value={readBy}
          options={READ_BY_OPTIONS}
          onChange={setReadBy}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isAnalyzing || !rawText.trim()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-55"
        >
          {isAnalyzing && (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-slate-950/30 border-t-slate-950"
            />
          )}
          {isAnalyzing ? 'Analyzing...' : 'Analyze Brief'}
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={isAnalyzing}
          className="min-h-11 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset
        </button>
      </div>

      <p className="mt-5 border-t border-white/[0.07] pt-4 text-xs leading-5 text-slate-400">
        Sensitive details are redacted in your browser before sending. The
        server stores no session data.
      </p>
    </form>
  )
}

export default RequestForm
