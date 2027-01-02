import { useRef, useState } from 'react'

const SAMPLE_BRIEFS = [
  {
    title: 'Neighborhood Bakery (Mixed Scope)',
    text: `Hi Maya,

We need a simple, modern website for our neighborhood bakery. People should be able to browse the menu, see opening hours, and send a catering request. It should work well on phones and feel fast. Could we have a first version ready around March 15? I can send the final menu and photos next week.

Our budget is about $4,000, but I need to confirm that with my co-founder. We have not picked a hosting provider yet. Please call me at +91 98765 43210 or email priya.shah@example.com if you have questions.

Thanks,
Priya`,
  },
  {
    title: 'Kothrud Clinic (Mostly Confirmed)',
    text: `Hi team,

We are ready to proceed with the Kothrud Clinic Appointment Portal. The scope and budget are officially approved by our director.

Confirmed requirements:
1. Build a 5-page responsive web application containing Home, Doctors, Services, Book Appointment, and Contact pages.
2. Patients must be able to filter doctors by specialty, select an available 30-minute time slot, and submit an appointment request storing name, phone number, email, and preferred date.
3. Clinic staff must be able to log in using email and password authentication, view pending appointment requests in a table, and mark each request as Approved or Rescheduled.
4. Automated confirmation emails must be sent to patients within 30 seconds of a booking submission using Resend.
5. Page load time must remain under 2.0 seconds on a standard 4G mobile connection.

Project constraints and responsibilities:
- Fixed budget: $6,500 (approved and finalized).
- Hosting: Deploy the frontend on Vercel and the backend on Railway with PostgreSQL.
- Target launch date: February 20, 2027.
- Assets and content: Our clinic coordinator will deliver all doctor photos, bios, and final clinic timings by January 10, 2027.
- Domain and DNS: Our IT administrator will manage domain registration and DNS records.

For coordination, please reach out to admin@kothrudclinic.in.

Regards,
Dr. Deshmukh`,
  },
  {
    title: 'Fintech Dashboard (Hard / Stress Test)',
    text: `Hi team,

We need a super modern, clean, ultra-fast fintech dashboard ASAP - something like Zerodha meets Notion, simple enough for my dad to use. Users must be able to log in with 2FA, upload CSV bank statements, view monthly expense pie charts, and export tax-ready PDFs. Wait, maybe skip 2FA for v1 if it takes too long, or actually keep it for compliance?

Budget is around ₹1,50,000 (or maybe $1,800 if we bill US), but I need to check with my CA and co-founder first. Could we launch the beta by next Friday or early March 2027? I'll share the brand logo, Figma wireframes, and sample CSV soon. Hosting isn't decided yet - AWS or Vercel?

For staging, use test key sk-live-9876543210abcdef123456. Ping me on WhatsApp at +91 98230 11223 or email founder.rohan@fintechdemo.in anytime!

Thanks,
Rohan`,
  },
]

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
  onMajorAction = () => {},
}) {
  const submitGuard = useRef(false)
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0)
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
        <div className="flex flex-wrap items-end gap-2">
          <label className="block space-y-1" htmlFor="sample-brief">
            <span className="block text-xs font-medium text-canvas/75">Demo brief</span>
            <select
              id="sample-brief"
              value={selectedSampleIndex}
              disabled={loading}
              onChange={(event) => setSelectedSampleIndex(Number(event.target.value))}
              className="max-w-full rounded-sm border border-[#D6C6A8] bg-[#F5EFE2] px-3 py-2 text-xs text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
            >
              {SAMPLE_BRIEFS.map((brief, index) => (
                <option key={brief.title} value={index}>
                  {brief.title}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setRawText(SAMPLE_BRIEFS[selectedSampleIndex].text)
              onMajorAction()
            }}
            disabled={loading}
            className="rounded-sm border border-[#D6C6A8] px-3 py-2 text-xs font-medium text-canvas transition-colors hover:bg-[#F5EFE2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 disabled:cursor-not-allowed"
          >
            Load sample brief
          </button>
        </div>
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
