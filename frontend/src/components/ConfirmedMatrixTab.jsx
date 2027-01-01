function formatCertainty(value) {
  return Number.isFinite(value) ? value.toFixed(2) : 'Not provided'
}

function RuleList({ rules }) {
  return Array.isArray(rules) && rules.length > 0 ? rules.join(', ') : 'None'
}

function ConfirmedMatrixTab({ data }) {
  const confirmed = Array.isArray(data.confirmed) ? data.confirmed : []
  const unclear = Array.isArray(data.unclear) ? data.unclear : []
  const missing = Array.isArray(data.missing) ? data.missing : []

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-sm border border-[rgba(31,61,43,0.16)] px-2.5 py-1.5">
          View: {data.view_mode || 'Not provided'}
        </span>
        <span className="rounded-sm border border-[rgba(31,61,43,0.16)] px-2.5 py-1.5">
          {confirmed.length} confirmed
        </span>
        <span className="rounded-sm border border-[rgba(31,61,43,0.16)] px-2.5 py-1.5">
          {unclear.length} unclear
        </span>
        <span className="rounded-sm border border-[rgba(31,61,43,0.16)] px-2.5 py-1.5">
          {missing.length} missing decisions
        </span>
      </div>

      <section aria-labelledby="confirmed-matrix-heading">
        <h3
          id="confirmed-matrix-heading"
          className="mb-3 font-display text-lg font-semibold text-canvas"
        >
          Confirmed requirements
        </h3>
        {confirmed.length === 0 ? (
          <p className="text-sm leading-relaxed text-canvas/75">
            No confirmed requirements were returned.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(31,61,43,0.14)] text-[11px] uppercase tracking-[0.12em] text-canvas/70">
                  <th scope="col" className="px-3 py-2 font-semibold">Category</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Exact quote</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Type</th>
                  <th scope="col" className="px-3 py-2 font-semibold">View</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Certainty</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Triggered rules</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Reasoning trace</th>
                </tr>
              </thead>
              <tbody>
                {confirmed.map((item, index) => (
                  <tr
                    key={item.id || `confirmed-${index}`}
                    className="border-b border-[rgba(31,61,43,0.14)] align-top last:border-b-0"
                  >
                    <th scope="row" className="px-3 py-3 text-left font-medium">
                      <span>{item.category}</span>
                      <span className="mt-1 block font-mono text-[11px] text-canvas/70">
                        {item.id}
                      </span>
                    </th>
                    <td className="px-3 py-3 leading-relaxed">
                      <span className="rounded-sm bg-[#C2D3B7] px-1.5 py-1 text-[#1F3D2B]">
                        {item.source_quote}
                      </span>
                    </td>
                    <td className="px-3 py-3">{item.req_type}</td>
                    <td className="px-3 py-3">{item.view_mode}</td>
                    <td className="px-3 py-3 font-mono">
                      {formatCertainty(item.certainty_factor)}
                    </td>
                    <td className="px-3 py-3 leading-relaxed">
                      <RuleList rules={item.triggered_rules} />
                    </td>
                    <td className="max-w-xs px-3 py-3 leading-relaxed">
                      {item.reasoning_trace || 'Not provided'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section
        aria-labelledby="unclear-matrix-heading"
        className="border-t border-[rgba(31,61,43,0.14)] pt-5"
      >
        <h3
          id="unclear-matrix-heading"
          className="mb-3 font-display text-lg font-semibold text-canvas"
        >
          Unclear requirements
        </h3>
        {unclear.length === 0 ? (
          <p className="text-sm leading-relaxed text-canvas/75">
            No unclear requirements were returned.
          </p>
        ) : (
          <ul className="space-y-3">
            {unclear.map((item, index) => (
              <li
                key={item.id || `unclear-${index}`}
                className="rounded-sm border border-[#D7BE8F] bg-[#F5EFE2] p-3"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-canvas/70">{item.id}</span>
                  <span className="rounded-sm bg-[#D7BE8F] px-2 py-1 font-semibold text-[#342914]">
                    {item.issue_type}
                  </span>
                  {item.vague_term && (
                    <span className="text-canvas/75">Term: {item.vague_term}</span>
                  )}
                  <span className="font-mono text-canvas/75">
                    CF {formatCertainty(item.certainty_factor)}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-canvas">
                  <span className="font-semibold">Exact quote:</span>{' '}
                  {item.source_quote || 'Not provided'}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-canvas/80">
                  <span className="font-semibold">Decision to clarify:</span>{' '}
                  {item.undecided_decision || 'Not provided'}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-canvas/75">
                  <span className="font-semibold">Triggered rules:</span>{' '}
                  <RuleList rules={item.triggered_rules} />
                </p>
                <p className="mt-1 text-xs leading-relaxed text-canvas/75">
                  <span className="font-semibold">Reasoning trace:</span>{' '}
                  {item.reasoning_trace || 'Not provided'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="missing-matrix-heading"
        className="border-t border-[rgba(31,61,43,0.14)] pt-5"
      >
        <h3
          id="missing-matrix-heading"
          className="mb-3 font-display text-lg font-semibold text-canvas"
        >
          Missing decisions
        </h3>
        {missing.length === 0 ? (
          <p className="text-sm leading-relaxed text-canvas/75">
            No missing decisions were returned.
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(31,61,43,0.14)]">
            {missing.map((item, index) => (
              <li key={item.id || `missing-${index}`} className="py-3 first:pt-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-canvas/70">{item.id}</span>
                  <span className="rounded-sm bg-accent px-2 py-1 font-semibold text-white">
                    {item.priority}
                  </span>
                  <span className="rounded-sm border border-[rgba(31,61,43,0.16)] px-2 py-1">
                    {item.question_group}
                  </span>
                  <span className="text-canvas/75">
                    {item.status || '[To be confirmed]'}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium text-canvas">
                  {item.category}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-canvas/80">
                  {item.undecided_decision}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-canvas">
                  {item.client_question}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export default ConfirmedMatrixTab
