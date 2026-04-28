const MetricCard = ({ label, value, helper, accent = "slate" }) => {
  const accentMap = {
    slate: "from-slate-600 to-slate-400 bg-slate-100 border border-slate-200 text-slate-600",
    red: "from-rose-600 to-rose-400 bg-rose-50 border border-rose-200 text-rose-600",
    green: "from-emerald-600 to-emerald-400 bg-emerald-50 border border-emerald-200 text-emerald-600",
    yellow: "from-amber-500 to-amber-300 bg-amber-50 border border-amber-200 text-amber-600",
  };

  return (
    <div className={`glass-panel p-6 rounded-3xl relative overflow-hidden group ${accentMap[accent]} bg-white shadow-sm`}>
      <div className={`absolute -right-4 -top-4 h-16 w-16 rounded-full blur-xl transition-all duration-500 group-hover:scale-150 ${accentMap[accent].split(' ')[1]}`}></div>
      <div className="relative z-10 flex flex-col h-full justify-between gap-4">
        <div>
           <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">
             {label}
           </p>
           <h3 className="text-4xl font-black text-slate-800 brand-font tracking-tight">{value}</h3>
        </div>
        {helper && <p className="mt-4 text-[13px] font-medium text-slate-500">{helper}</p>}
      </div>
    </div>
  );
};

export default MetricCard;
