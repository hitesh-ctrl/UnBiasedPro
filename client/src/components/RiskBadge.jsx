const riskClasses = {
  HIGH: "text-rose-700 bg-rose-100",
  MEDIUM: "text-amber-700 bg-amber-100",
  LOW: "text-emerald-700 bg-emerald-100",
};

const RiskBadge = ({ risk, score, ratio, helper }) => (
  <div className="neu-card flex flex-col items-center justify-center p-8 text-center">
    <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Bias Risk Meter</p>
    <div className="mt-6 flex h-36 w-36 items-center justify-center rounded-full bg-[#e4e7eb] shadow-[12px_12px_24px_#c5c8cc,-12px_-12px_24px_#fbffff]">
      <div className="neu-inset flex h-28 w-28 items-center justify-center rounded-full">
        <div>
          <p className="text-4xl font-bold text-slate-800">{score}%</p>
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Score</p>
        </div>
      </div>
    </div>
    <span
      className={`mt-6 rounded-full px-4 py-2 text-sm font-semibold ${riskClasses[risk] || riskClasses.LOW}`}
    >
      {risk}
    </span>
    <p className="mt-4 text-sm text-slate-500">
      Adverse impact ratio: <span className="font-semibold text-slate-700">{ratio}%</span>
    </p>
    {helper ? <p className="mt-2 max-w-xs text-sm text-slate-500">{helper}</p> : null}
  </div>
);

export default RiskBadge;
