import { useEffect, useState } from "react";
import BeforeAfterCard from "./BeforeAfterCard";
import MetricCard from "./MetricCard";
import RiskBadge from "./RiskBadge";
import { simulateFix } from "../lib/api";

const GroupPanel = ({ title, group, accentClass }) => (
  <div className="rounded-[28px] bg-white/45 p-5 shadow-inner">
    <div className="flex items-center justify-between">
      <p className="text-sm uppercase tracking-[0.22em] text-slate-500">{title}</p>
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accentClass}`}>
        {group.selection_rate}%
      </span>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
      <div>
        <p className="text-slate-500">Count</p>
        <p className="mt-1 text-xl font-semibold text-slate-800">{group.count}</p>
      </div>
      <div>
        <p className="text-slate-500">Selected</p>
        <p className="mt-1 text-xl font-semibold text-slate-800">
          {group.selected_count}
        </p>
      </div>
      <div>
        <p className="text-slate-500">Rejected</p>
        <p className="mt-1 text-xl font-semibold text-slate-800">
          {group.rejected_count}
        </p>
      </div>
      <div>
        <p className="text-slate-500">Representation</p>
        <p className="mt-1 text-xl font-semibold text-slate-800">
          {group.representation_percent}%
        </p>
      </div>
    </div>
  </div>
);

const Dashboard = ({
  datasetRows,
  analysis,
  explanation,
  simulation,
  onBack,
  loadingWhatIf,
  setLoadingWhatIf,
  setWhatIfSimulation,
  whatIfSimulation,
}) => {
  const [whatIfRate, setWhatIfRate] = useState(analysis.female_selection_rate);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        setLoadingWhatIf(true);
        const response = await simulateFix(datasetRows, whatIfRate);
        setWhatIfSimulation(response.simulation);
      } catch {
        // Ignore transient what-if errors to keep the dashboard responsive.
      } finally {
        setLoadingWhatIf(false);
      }
    }, 180);

    return () => clearTimeout(timeoutId);
  }, [datasetRows, setLoadingWhatIf, setWhatIfSimulation, whatIfRate]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-slate-500">
            Dashboard
          </p>
          <h1 className="mt-2 text-4xl font-semibold text-slate-800">
            Unbiased AI Decision System
          </h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Real-time bias scoring, Gemini-based explainability, and fairness
            simulation in one clean demo surface.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="neu-button rounded-2xl px-5 py-3 text-sm font-semibold text-slate-700"
        >
          Upload Another Dataset
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <RiskBadge
          risk={analysis.bias_risk}
          score={analysis.bias_score}
          ratio={analysis.adverse_impact_ratio}
          helper={`${analysis.estimated_additional_selections_needed} additional ${analysis.lower_group} selection(s) needed to reach parity.`}
        />

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Overall Selection Rate"
            value={`${analysis.overall_selection_rate}%`}
            helper="Across the full dataset"
          />
          <MetricCard
            label="Selected Records"
            value={analysis.selected_count}
            helper="Total approved candidates"
          />
          <MetricCard
            label="Male Count"
            value={analysis.male_count}
            helper="Records marked as M"
          />
          <MetricCard
            label="Female Count"
            value={analysis.female_count}
            helper="Records marked as F"
          />
          <MetricCard
            label="Male Selection Rate"
            value={`${analysis.male_selection_rate}%`}
            helper="Selected male candidates"
            accent="red"
          />
          <MetricCard
            label="Female Selection Rate"
            value={`${analysis.female_selection_rate}%`}
            helper="Selected female candidates"
            accent="green"
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Explainable AI
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-800">
              Gemini explanation
            </h3>
            <p className="mt-4 text-slate-600">{explanation.explanation}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                Lower group: {analysis.lower_group}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                Parity target: {analysis.parity_target_rate}%
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
                Adverse impact: {analysis.adverse_impact_ratio}%
              </span>
            </div>
          </div>

          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Audit Concerns
            </p>
            <div className="mt-4 space-y-3">
              {(explanation.concerns?.length
                ? explanation.concerns
                : analysis.warnings
              ).map((item) => (
                <div
                  key={item}
                  className="rounded-[24px] bg-amber-50 px-4 py-4 text-slate-700 shadow-inner"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Recommendations
            </p>
            <div className="mt-4 space-y-3">
              {explanation.recommendations.map((item) => (
                <div
                  key={item}
                  className="rounded-[24px] bg-white/50 px-4 py-4 text-slate-600 shadow-inner"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>

          <BeforeAfterCard simulation={simulation} />
        </div>

        <div className="space-y-6">
          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Group Audit
            </p>
            <div className="mt-4 grid gap-4">
              <GroupPanel
                title="Male Group"
                group={analysis.groups.male}
                accentClass="bg-rose-100 text-rose-700"
              />
              <GroupPanel
                title="Female Group"
                group={analysis.groups.female}
                accentClass="bg-emerald-100 text-emerald-700"
              />
            </div>
          </div>

          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              What-If Simulator
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-800">
              Tweak female selection rate
            </h3>
            <p className="mt-3 text-slate-600">
              Move the slider to simulate how bias score changes if female
              selection improves.
            </p>

            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
                <span>Female selection rate</span>
                <span>{whatIfRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={whatIfRate}
                onChange={(event) => setWhatIfRate(Number(event.target.value))}
                className="w-full accent-slate-700"
              />
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <MetricCard
                label="Real-Time Bias Score"
                value={`${whatIfSimulation.after.bias_score}%`}
                helper={loadingWhatIf ? "Updating..." : `${whatIfSimulation.after.bias_risk} risk`}
                accent={whatIfSimulation.after.bias_color}
              />
              <MetricCard
                label="Adverse Impact Ratio"
                value={`${whatIfSimulation.after.adverse_impact_ratio}%`}
                helper="After slider adjustment"
                accent={whatIfSimulation.after.bias_color}
              />
            </div>
            <div className="mt-4 rounded-[24px] bg-white/45 px-4 py-4 text-sm text-slate-600 shadow-inner">
              {whatIfSimulation.changed_candidate_count} simulated record-level
              change(s) would be required at this setting.
            </div>
          </div>

          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Dataset Snapshot
            </p>
            <div className="mt-4 overflow-hidden rounded-[28px] bg-white/45 shadow-inner">
              <div className="grid grid-cols-3 gap-2 border-b border-slate-200 px-4 py-3 text-xs uppercase tracking-[0.18em] text-slate-500">
                <span>Name</span>
                <span>Gender</span>
                <span>Selected</span>
              </div>
              <div className="max-h-72 overflow-auto">
                {datasetRows.map((row, index) => (
                  <div
                    key={`${row.name}-${index}`}
                    className="grid grid-cols-3 gap-2 px-4 py-3 text-sm text-slate-600 odd:bg-white/40"
                  >
                    <span>{row.name}</span>
                    <span>{row.gender}</span>
                    <span>{row.selected}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
