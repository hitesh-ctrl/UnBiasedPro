const MetricCard = ({ label, value, helper, accent = "slate" }) => {
  const accentMap = {
    slate: "from-slate-600 to-slate-400",
    red: "from-rose-600 to-orange-400",
    green: "from-emerald-600 to-lime-400",
    yellow: "from-amber-500 to-yellow-300",
  };

  return (
    <div className="neu-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm uppercase tracking-[0.22em] text-slate-500">{label}</p>
        <div className={`h-2.5 w-16 rounded-full bg-gradient-to-r ${accentMap[accent]}`} />
      </div>
      <p className="text-3xl font-semibold text-slate-800">{value}</p>
      {helper ? <p className="mt-2 text-sm text-slate-500">{helper}</p> : null}
    </div>
  );
};

export default MetricCard;
