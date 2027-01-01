function Metric({ label, value, highlighted = false }) {
  return (
    <div className="rounded-sm border border-[rgba(31,61,43,0.14)] bg-[#F5EFE2] px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-canvas/70">
        {label}
      </p>
      <p
        className={`mt-1 text-lg font-semibold ${
          highlighted ? 'text-[#6B4C24]' : 'text-canvas'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function ConfirmedMatrixTab({
  confirmed,
  unclear,
  downgradedCount = 0,
}) {
  const confirmedItems = Array.isArray(confirmed) ? confirmed : []
  const unclearItems = Array.isArray(unclear) ? unclear : []

  return (
    <div className="space-y-7">
      <section aria-label="Quote verification summary">
        <div className="grid gap-2 sm:grid-cols-3">
          <Metric label="Confirmed" value={confirmedItems.length} />
          <Metric label="Unclear" value={unclearItems.length} highlighted />
          {downgradedCount > 0 && (
            <Metric label="Downgraded" value={downgradedCount} highlighted />
          )}
        </div>
      </section>

      <section aria-labelledby="confirmed-matrix-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3
            id="confirmed-matrix-heading"
            className="font-display text-lg font-semibold text-canvas"
          >
            Verified requirements
          </h3>
          <span className="text-xs text-canvas/70">
            {confirmedItems.length} items
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[rgba(31,61,43,0.14)] text-[11px] uppercase tracking-[0.12em] text-canvas/70">
                <th scope="col" className="px-3 py-2 font-semibold">
                  Requirement
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Category
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Exact Quote
                </th>
                <th scope="col" className="px-3 py-2 font-semibold">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {confirmedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-sm leading-relaxed text-canvas/75"
                  >
                    No verified requirements were returned.
                  </td>
                </tr>
              ) : (
                confirmedItems.map((item, index) => (
                  <tr
                    key={item.req_id || `confirmed-${index}`}
                    className="border-b border-[rgba(31,61,43,0.14)] align-top last:border-b-0"
                  >
                    <th
                      scope="row"
                      className="px-3 py-3 text-left font-medium leading-relaxed text-canvas"
                    >
                      {item.statement || 'No requirement statement supplied.'}
                      {item.req_id && (
                        <span className="mt-1 block font-mono text-[11px] text-canvas/70">
                          {item.req_id}
                        </span>
                      )}
                    </th>
                    <td className="px-3 py-3 text-canvas/80">
                      {item.category || 'Uncategorized'}
                    </td>
                    <td className="px-3 py-3">
                      {item.exact_quote ? (
                        <span className="rounded-sm bg-[#C2D3B7] px-1.5 py-1 leading-relaxed text-[#1F3D2B]">
                          {item.exact_quote}
                        </span>
                      ) : (
                        <span className="text-canvas/70">No source quote</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-sm border border-[rgba(31,61,43,0.14)] px-2 py-1 text-xs font-medium text-canvas">
                        Verified
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="unclear-items-heading">
        <div className="mb-3 flex items-center justify-between gap-3 border-t border-[rgba(31,61,43,0.14)] pt-5">
          <h3
            id="unclear-items-heading"
            className="font-display text-lg font-semibold text-canvas"
          >
            Unclear or unverified
          </h3>
          <span className="text-xs text-canvas/70">
            {unclearItems.length} items
          </span>
        </div>
        {unclearItems.length === 0 ? (
          <p className="text-sm leading-relaxed text-canvas/75">
            No unclear or unverified items were returned.
          </p>
        ) : (
          <ul className="space-y-3">
            {unclearItems.map((item, index) => (
              <li
                key={item.req_id || `unclear-${index}`}
                className="rounded-sm border border-[#D7BE8F] bg-[#F5EFE2] p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {item.req_id && (
                    <span className="font-mono text-[11px] text-canvas/70">
                      {item.req_id}
                    </span>
                  )}
                  {item.vague_term && (
                    <span className="rounded-sm bg-[#D7BE8F] px-2 py-1 text-xs font-semibold text-[#342914]">
                      {item.vague_term}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-canvas">
                  {item.exact_quote || 'No source quote supplied.'}
                </p>
                {item.cannot_decide && (
                  <p className="mt-2 text-sm leading-relaxed text-canvas/80">
                    {item.cannot_decide}
                  </p>
                )}
                {item.suggested_rewrite && (
                  <p className="mt-2 text-sm leading-relaxed text-canvas">
                    <span className="font-semibold">Suggested rewrite:</span>{' '}
                    {item.suggested_rewrite}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default ConfirmedMatrixTab
