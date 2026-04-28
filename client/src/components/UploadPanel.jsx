import { Bot, ChartBar, Scale, SlidersHorizontal } from "lucide-react";

const UploadPanel = ({
  file,
  onFileChange,
  onSubmit,
  loading,
  error,
  domainContext,
  setDomainContext,
  csvHeaders,
  protectedAttribute,
  setProtectedAttribute,
}) => {
  const groupOptions = csvHeaders.filter(
    (header) => header.toLowerCase() !== "selected",
  );

  return (
  <div className="grid gap-12 lg:grid-cols-[1fr_400px]">
    <section className="glass-panel rounded-[2rem] p-10 lg:p-14 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-32 bg-amber-400/20 blur-[120px] rounded-full group-hover:bg-amber-400/30 transition-colors duration-700"></div>
      
      <div className="relative z-10">
        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 text-amber-700 text-sm font-bold tracking-wider mb-6 border border-amber-200/50 shadow-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span> ML Data Engineering Platform
        </span>
        
        <h1 className="text-4xl md:text-6xl font-black leading-[1.1] text-slate-800 brand-font tracking-tight">
          Block biased models <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-rose-500">before</span> they train.
        </h1>
        
        <p className="mt-8 max-w-2xl text-xl text-slate-600 leading-relaxed">
          The ultimate CI/CD hook for Machine Learning teams. Upload training data, run structural pipeline tests, expose hidden proxy-overfitting, and block vulnerable models from shipping to production.
        </p>

        <div className="mt-12 rounded-[24px] bg-white/60 p-8 border border-white/80 shadow-sm backdrop-blur-md">
          <div className="mb-6">
            <label className="block text-sm font-bold tracking-wide text-slate-700 uppercase mb-3 ml-1">
              1. Target Model Architecture / Domain
            </label>
            <div className="relative">
              <select 
                className="w-full appearance-none rounded-2xl border-2 border-slate-200 px-6 py-4 bg-white/50 text-slate-800 font-semibold focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition-all outline-none"
                value={domainContext}
                onChange={(e) => setDomainContext(e.target.value)}
              >
                <option value="Hiring / HR Classifier Network">HR Classifier Network</option>
                <option value="Loan Approval Risk Model">Loan Default Risk Model</option>
                <option value="Medical Triage Prediction">Medical Triage Prediction</option>
                <option value="University Admission Score Regressor">Admission Score Regressor</option>
                <option value="General ML Deployment">Generic ML Classifier</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-6 text-slate-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold tracking-wide text-slate-700 uppercase mb-3 ml-1">
              2. Inject Training Data
            </label>
            <label
              htmlFor="dataset"
              className={`flex flex-col items-center justify-center rounded-[20px] border-2 border-dashed ${file ? 'border-amber-400 bg-amber-50/50' : 'border-slate-300 bg-white/30 hover:border-amber-300 hover:bg-amber-50/30'} px-8 py-12 text-center cursor-pointer transition-all duration-300 group`}
            >
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors ${file ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-500'}`}>
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
              </div>
              <span className="text-xl font-bold text-slate-800">
                {file ? file.name : "Drop pre-processed .csv payload here"}
              </span>
              <span className="mt-3 text-sm font-medium text-slate-500">
                Requirements: <span className="font-mono bg-slate-200/50 px-2 py-1 rounded">selected</span> plus a group column such as <span className="font-mono bg-slate-200/50 px-2 py-1 rounded">group</span>, <span className="font-mono bg-slate-200/50 px-2 py-1 rounded">race</span>, or <span className="font-mono bg-slate-200/50 px-2 py-1 rounded">gender</span>
              </span>
            </label>
            <input id="dataset" type="file" accept=".csv" className="hidden" onChange={onFileChange} />
          </div>

          {file && (
            <div className="mt-6">
              <label className="block text-sm font-bold tracking-wide text-slate-700 uppercase mb-3 ml-1">
                3. Fairness Group Column
              </label>
              <div className="relative">
                <select
                  className="w-full appearance-none rounded-2xl border-2 border-slate-200 px-6 py-4 bg-white/50 text-slate-800 font-semibold focus:border-amber-400 focus:ring-4 focus:ring-amber-400/20 transition-all outline-none"
                  value={protectedAttribute}
                  onChange={(event) => setProtectedAttribute(event.target.value)}
                >
                  <option value="">Choose group column</option>
                  {groupOptions.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-6 text-slate-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onSubmit}
            disabled={!file || !protectedAttribute || loading}
            className="advanced-button mt-8 w-full rounded-2xl bg-slate-900 border-b-4 border-slate-950 px-8 py-5 text-lg font-bold text-white shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <svg className="animate-spin h-5 w-5 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Executing ML Pipeline Checks...
              </span>
            ) : "Execute Pre-Training Pipeline Check"}
          </button>


          {error && (
            <div className="mt-6 flex items-start gap-4 rounded-2xl bg-rose-50 border border-rose-200 px-6 py-4 text-sm text-rose-700 font-medium">
              <svg className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              {error}
            </div>
          )}
        </div>
      </div>
    </section>

    <aside className="space-y-6">
      <div className="glass-panel p-8 rounded-[2rem]">
        <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-6">CI/CD Pre-Flight Checks</h3>
        <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
          {[
            {Icon: ChartBar, title: "Target Feature Disparity", desc: "Label imbalance auditing"},
            {Icon: Bot, title: "Gemini Quality Analysis", desc: "Feature leakage & noise check"},
            {Icon: Scale, title: "Deployment Compliance", desc: "Model risk categorization"},
            {Icon: SlidersHorizontal, title: "Hyperparameter Tuning", desc: "Interactive mitigation"}
          ].map((step, i) => (
             <div key={i} className="relative flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm z-10 w-full group transition-all hover:border-amber-200">
               <div className="w-10 h-10 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-full text-lg shadow-inner group-hover:bg-amber-50 group-hover:border-amber-200 transition-colors">
                 <step.Icon className="h-5 w-5 text-slate-500 group-hover:text-amber-500" />
               </div>
               <div>
                 <p className="font-bold text-slate-800">{step.title}</p>
                 <p className="text-xs font-semibold text-slate-500 mt-1">{step.desc}</p>
               </div>
             </div>
          ))}
        </div>
      </div>
    </aside>
  </div>
  );
};

export default UploadPanel;
