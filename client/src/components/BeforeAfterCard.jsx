const SummaryRow = ({ label, beforeValue, afterValue }) => (
  <div className="grid grid-cols-3 gap-3 rounded-3xl bg-white/40 p-3 text-sm text-slate-600">
    <span>{label}</span>
    <span className="font-medium text-rose-700">{beforeValue}</span>
    <span className="font-medium text-emerald-700">{afterValue}</span>
  </div>
);

const getGroupEntries = (analysis) =>
  analysis.group_entries || Object.values(analysis.groups || {});

const BeforeAfterCard = ({ simulation }) => {
  const beforeGroups = getGroupEntries(simulation.before);

  return (
    <div className="neu-card p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
            Before vs After Bias Visualization
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-800">
            Clear bias improvement simulation
          </h3>
        </div>
        <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600 shadow-inner">
          {simulation.auto_fix_summary}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[28px] bg-gradient-to-br from-rose-100 to-orange-50 p-5 shadow-inner">
          <p className="text-sm uppercase tracking-[0.22em] text-rose-700">
            Before
          </p>
          <p className="mt-3 text-4xl font-bold text-slate-800">
            {simulation.before.bias_score}%
          </p>
          <p className="mt-1 text-slate-600">{simulation.before.bias_risk} risk</p>
        </div>

        <div className="rounded-[28px] bg-gradient-to-br from-emerald-100 to-lime-50 p-5 shadow-inner">
          <p className="text-sm uppercase tracking-[0.22em] text-emerald-700">
            After
          </p>
          <p className="mt-3 text-4xl font-bold text-slate-800">
            {simulation.after.bias_score}%
          </p>
          <p className="mt-1 text-slate-600">{simulation.after.bias_risk} risk</p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <div className="grid grid-cols-3 gap-3 px-3 text-xs uppercase tracking-[0.18em] text-slate-500">
          <span>Metric</span>
          <span>Before</span>
          <span>After</span>
        </div>
        {beforeGroups.map((group) => (
          <SummaryRow
            key={group.key}
            label={`${group.label} Selection Rate`}
            beforeValue={`${group.selection_rate}%`}
            afterValue={`${simulation.after.groups[group.key]?.selection_rate ?? 0}%`}
          />
        ))}
        <SummaryRow
          label="Disparity"
          beforeValue={`${simulation.before.disparity_percent}%`}
          afterValue={`${simulation.after.disparity_percent}%`}
        />
        <SummaryRow
          label="Adverse Impact Ratio"
          beforeValue={`${simulation.before.adverse_impact_ratio}%`}
          afterValue={`${simulation.after.adverse_impact_ratio}%`}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[28px] bg-white/45 p-5 shadow-inner">
          <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
            Operational Change
          </p>
          <p className="mt-3 text-3xl font-bold text-slate-800">
            {simulation.changed_candidate_count}
          </p>
          <p className="mt-1 text-slate-600">
            record-level adjustment(s) needed for the{" "}
            {simulation.target_group_label || simulation.target_group} group to hit{" "}
            {simulation.target_rate}%
          </p>
        </div>

        <div className="rounded-[28px] bg-white/45 p-5 shadow-inner">
          <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
            Record Impact
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {simulation.changed_candidates.length ? (
              simulation.changed_candidates.slice(0, 8).map((record) => (
                <span
                  key={`${record.name}-${record.action}`}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700"
                >
                  {record.name} - {record.action}
                </span>
              ))
            ) : (
              <p className="text-slate-600">No record status change required.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BeforeAfterCard;
