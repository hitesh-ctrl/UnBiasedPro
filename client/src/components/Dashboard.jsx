import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CornerDownRight,
  Dot,
  FlaskConical,
  Lightbulb,
  Scale,
  Search,
  ShieldAlert,
} from "lucide-react";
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
  domainContext,
  protectedAttribute: selectedProtectedAttribute,
}) => {
  const groupEntries = analysis.group_entries || Object.values(analysis.groups || {});
  const targetGroupKey = analysis.lower_group;
  const targetGroupLabel = analysis.lower_group_label || analysis.lower_group;
  const targetGroupSelectionRate = analysis.groups[targetGroupKey].selection_rate;
  const higherGroupLabel = analysis.higher_group_label || analysis.higher_group;
  const protectedAttribute = analysis.protected_attribute || selectedProtectedAttribute || "group";
  const [whatIfRate, setWhatIfRate] = useState(targetGroupSelectionRate);

  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        setLoadingWhatIf(true);
        const response = await simulateFix(datasetRows, whatIfRate, protectedAttribute);
        setWhatIfSimulation(response.simulation);
      } catch {
        // Ignore transient what-if errors to keep the dashboard responsive.
      } finally {
        setLoadingWhatIf(false);
      }
    }, 180);

    return () => clearTimeout(timeoutId);
  }, [datasetRows, protectedAttribute, setLoadingWhatIf, setWhatIfSimulation, whatIfRate]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] pl-1 text-slate-400 font-bold mb-1">
            ML Training Data / <span className="text-amber-500">Model Audit Readiness</span>
          </p>
          <h1 className="mt-2 text-4xl lg:text-5xl font-black text-slate-800 brand-font tracking-tight">
            AI Training Dataset & Architecture Audit
          </h1>
          <div className="mt-4 flex items-center gap-3">
             <div className="bg-slate-200/60 rounded-full px-4 py-1.5 text-slate-700 font-bold text-sm inline-flex items-center gap-2 border border-slate-300/50 shadow-sm">
               <span>Context:</span>
               <span className="text-slate-900 border-b-2 border-amber-400 leading-tight">{domainContext}</span>
             </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="advanced-button rounded-2xl bg-white hover:bg-slate-50 px-6 py-4 text-sm font-bold text-slate-800 shadow-sm border border-slate-200 flex items-center gap-2 group"
        >
          <svg className="w-5 h-5 text-amber-500 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
          Audit New Pipeline Job
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <RiskBadge
          risk={analysis.bias_risk}
          score={analysis.bias_score}
          ratio={analysis.adverse_impact_ratio}
          helper={`${analysis.estimated_additional_selections_needed} additional ${targetGroupLabel} target-labels needed for statistically safe training.`}
        />

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Overall Selection Rate"
            value={`${analysis.overall_selection_rate}%`}
            helper="Baseline target distribution"
          />
          <MetricCard
            label="Positive Targets"
            value={analysis.selected_count}
            helper="Records with positive label"
          />
          <MetricCard
            label="Group Column"
            value={protectedAttribute}
            helper={`${analysis.group_count} groups detected`}
          />
          <MetricCard
            label="Lower Group"
            value={targetGroupLabel}
            helper={`${analysis.groups[targetGroupKey].selection_rate}% positive rate`}
          />
          <MetricCard
            label="Higher Group"
            value={higherGroupLabel}
            helper={`${analysis.groups[analysis.higher_group].selection_rate}% positive rate`}
            accent="red"
          />
          <MetricCard
            label="Group Gap"
            value={`${analysis.disparity_percent}%`}
            helper={`${protectedAttribute} selection disparity`}
            accent="green"
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <div className="neu-card p-6 border-t-4 border-amber-400">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <ShieldAlert className="h-7 w-7 text-amber-500" /> Training Data Status & Quality
            </h3>
            <p className="mt-4 text-slate-700 font-medium leading-relaxed">{explanation.explanation}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-amber-100 px-4 py-1.5 font-bold text-sm text-amber-800 border border-amber-200 shadow-sm">
                Group column: {protectedAttribute}
              </span>
              <span className="rounded-full bg-amber-100 px-4 py-1.5 font-bold text-sm text-amber-800 border border-amber-200 shadow-sm">
                Lower group: {targetGroupLabel}
              </span>
              <span className="rounded-full bg-emerald-100 px-4 py-1.5 font-bold text-sm text-emerald-800 border border-emerald-200 shadow-sm">
                Target: {analysis.parity_target_rate}%
              </span>
              <span className="rounded-full bg-rose-100 px-4 py-1.5 font-bold text-sm text-rose-800 border border-rose-200 shadow-sm">
                Adverse impact: {analysis.adverse_impact_ratio}%
              </span>
            </div>
          </div>

          {(explanation.proxy_risks && explanation.proxy_risks.length > 0) && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="glass-panel p-6 bg-rose-50/50 border border-rose-100 rounded-3xl relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-rose-300/30 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3 relative z-10">
                  <AlertTriangle className="h-8 w-8 text-rose-500" /> Hidden Proxy Threats
                </h3>
                <p className="mt-2 text-rose-800/80 text-sm font-bold relative z-10 leading-snug">
                  Variables outside demographic data acting as hidden filters
                </p>
                <div className="mt-5 space-y-3 relative z-10">
                  {explanation.proxy_risks.map((item, i) => (
                    <div key={i} className="rounded-2xl bg-white/90 p-4 shadow-sm border border-rose-100 text-slate-800 text-[15px] font-medium leading-relaxed flex items-start gap-3">
                      <Dot className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="glass-panel p-6 bg-blue-50/60 border border-blue-100 rounded-3xl relative overflow-hidden group">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-300/30 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3 relative z-10">
                  <Scale className="h-8 w-8 text-blue-500" /> Regulatory Impact
                </h3>
                <p className="mt-2 text-blue-800/80 text-sm font-bold relative z-10 leading-snug">
                  Violations mapped to legal compliance & AI frameworks
                </p>
                <div className="mt-5 space-y-3 relative z-10">
                  {explanation.regulatory_impact.map((item, i) => (
                    <div key={i} className="rounded-2xl bg-white/90 p-4 shadow-sm border border-blue-100 text-slate-800 text-[15px] font-medium leading-relaxed flex items-start gap-3">
                      <Dot className="mt-0.5 h-5 w-5 shrink-0 text-blue-500" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* New Advanced Integrity & Vulnerability Metrics */}
          {(explanation.dataset_flaws && explanation.dataset_flaws.length > 0 || explanation.model_vulnerabilities && explanation.model_vulnerabilities.length > 0) && (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Dataset Flaws */}
              {explanation.dataset_flaws && explanation.dataset_flaws.length > 0 && (
                <div className="glass-panel p-8 bg-purple-50/40 border-t-[5px] border-purple-500 rounded-[2rem]">
                  <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                    <FlaskConical className="h-8 w-8 text-purple-500" /> Dataset Integrity Flaws
                  </h3>
                  <p className="mt-2 text-purple-800/80 text-sm font-bold leading-snug">
                    Structural errors and biases built into the data collection
                  </p>
                  <div className="mt-6 space-y-4">
                    {explanation.dataset_flaws.map((flaw, i) => (
                      <div key={i} className="rounded-2xl bg-white/80 p-5 text-slate-700 shadow-sm text-[15px] font-medium leading-relaxed border border-purple-100 flex flex-col gap-2">
                        <div className="flex justify-between items-start gap-1">
                          <strong className="text-purple-900 leading-tight">{flaw.flaw}</strong>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${flaw.severity === 'HIGH' ? 'bg-rose-100 text-rose-700' : flaw.severity === 'MEDIUM' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {flaw.severity}
                          </span>
                        </div>
                        <p className="text-sm mt-1 text-slate-600">{flaw.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Model Vulnerabilities */}
              {explanation.model_vulnerabilities && explanation.model_vulnerabilities.length > 0 && (
                <div className="glass-panel p-8 bg-indigo-50/40 border-t-[5px] border-indigo-500 rounded-[2rem]">
                  <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                    <Bot className="h-8 w-8 text-indigo-500" /> Model Vulnerabilities
                  </h3>
                  <p className="mt-2 text-indigo-800/80 text-sm font-bold leading-snug">
                    How AI software models will break if deployed on this data
                  </p>
                  <div className="mt-6 space-y-4">
                    {explanation.model_vulnerabilities.map((vuln, i) => (
                      <div key={i} className="rounded-2xl bg-white/80 p-5 text-slate-700 shadow-sm text-[15px] font-medium leading-relaxed border border-indigo-100 flex flex-col gap-3">
                        <div>
                           <strong className="text-indigo-900 block leading-tight">{vuln.vulnerability}</strong>
                           <span className="text-indigo-600 font-semibold text-xs mt-1 block">Trigger: {vuln.trigger}</span>
                        </div>
                        <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100/50">
                           <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Mitigation / Fix</span>
                           <p className="text-[13px] text-slate-700 leading-relaxed">{vuln.mitigation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div className="glass-panel p-8 bg-orange-50/40 border-t-[5px] border-orange-400 rounded-[2rem]">
              <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                <Search className="h-8 w-8 text-orange-500" /> Feature Leakage & Noise
              </h3>
              <p className="mt-2 text-orange-800/80 text-sm font-bold leading-snug">
                Data noise skewing gradient descent 
              </p>
              <div className="mt-6 space-y-4">
                {(explanation.concerns?.length ? explanation.concerns : analysis.warnings).map((item, i) => (
                  <div key={i} className="rounded-2xl bg-white/80 p-5 text-slate-700 shadow-sm text-[15px] font-medium leading-relaxed border border-orange-100 flex items-start gap-3">
                     <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                     {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel p-8 bg-emerald-50/40 border-t-[5px] border-emerald-500 rounded-[2rem]">
              <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                <Lightbulb className="h-8 w-8 text-emerald-500" /> Pipeline Engineering Fixes
              </h3>
              <p className="mt-2 text-emerald-800/80 text-sm font-bold leading-snug">
                Actionable data engineering steps for MLOps
              </p>
              <div className="mt-6 space-y-4">
                {explanation.recommendations.map((item, i) => (
                  <div key={i} className="rounded-2xl bg-white/80 p-5 text-slate-800 border min-h-[50px] shadow-sm border-emerald-100/50 text-[15px] font-semibold leading-relaxed flex items-start gap-3">
                     <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                     {item}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <BeforeAfterCard simulation={simulation} />
        </div>

        <div className="space-y-6">
          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Class Imbalance Context
            </p>
            <div className="mt-4 grid gap-4">
              {groupEntries.map((group, index) => (
                <GroupPanel
                  key={group.key}
                  title={`${group.label} Group`}
                  group={group}
                  accentClass={
                    index % 2 === 0
                      ? "bg-rose-100 text-rose-700"
                      : "bg-emerald-100 text-emerald-700"
                  }
                />
              ))}
            </div>
          </div>

          <div className="neu-card p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
              Hyperparameter / Class Weighting Simulator
            </p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-800">
              Simulate Target Variable Restructuring
            </h3>
            <p className="mt-3 text-slate-600">
              Move the slider to simulate how the bias score changes if the
              lower-selection group improves.
            </p>

            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
                <span>{targetGroupLabel} selection rate</span>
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
                <span>{protectedAttribute}</span>
                <span>Selected</span>
              </div>
              <div className="max-h-72 overflow-auto">
                {datasetRows.map((row, index) => (
                  <div
                    key={`${row.name}-${index}`}
                    className="grid grid-cols-3 gap-2 px-4 py-3 text-sm text-slate-600 odd:bg-white/40"
                  >
                    <span>{row.name}</span>
                    <span>{row[protectedAttribute]}</span>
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
