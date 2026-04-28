const riskClasses = {
  HIGH: "text-rose-700 bg-rose-100/50 border border-rose-200",
  MEDIUM: "text-orange-700 bg-orange-100/50 border border-orange-200",
  LOW: "text-emerald-700 bg-emerald-100/50 border border-emerald-200",
};

const borderClasses = {
  HIGH: "border-t-[5px] border-rose-500",
  MEDIUM: "border-t-[5px] border-orange-500",
  LOW: "border-t-[5px] border-emerald-500",
};

const RiskBadge = ({ risk, score, ratio, helper }) => (
  <div className={`glass-panel flex flex-col items-center justify-center p-8 text-center rounded-[2rem] relative overflow-hidden group ${borderClasses[risk] || borderClasses.LOW}`}>
    <div className={`absolute top-0 right-0 w-48 h-48 -mr-16 -mt-16 rounded-full blur-3xl opacity-20 ${riskClasses[risk]} transition-transform duration-700 group-hover:scale-125`}></div>
    <span className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-[0.2em] relative z-10 uppercase ${riskClasses[risk] || riskClasses.LOW}`}>
      Training Data & Model Threat Level
    </span>
    
    <div className="mt-6 flex h-40 w-40 items-center justify-center rounded-full bg-white shadow-xl relative z-10 border border-slate-100">
      <div className="flex h-32 w-32 items-center justify-center rounded-full bg-slate-50 border border-slate-200 inset-shadow-sm">
        <div>
          <p className="text-5xl font-black text-slate-800 brand-font tracking-tighter">{score}</p>
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400 mt-1">Disparity</p>
        </div>
      </div>
    </div>
    
    <h2 className="mt-6 text-4xl font-black brand-font tracking-tight text-slate-800 relative z-10">
      {risk}
    </h2>
    
    <p className="mt-4 text-[15px] text-slate-500 font-medium relative z-10">
      Adverse impact ratio: <span className="font-bold text-slate-800">{ratio}%</span>
    </p>
    
    {helper ? (
       <div className="mt-5 rounded-2xl bg-amber-50 border border-amber-100 p-4 relative z-10 max-w-sm">
          <p className="text-sm font-semibold text-amber-800 leading-snug">{helper}</p>
       </div>
    ) : null}
  </div>
);

export default RiskBadge;
