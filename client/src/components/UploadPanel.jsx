const sampleCsv = `name,gender,selected
A,M,1
B,F,0
C,M,1
D,F,0`;

const UploadPanel = ({ file, onFileChange, onSubmit, loading, error }) => (
  <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
    <section className="neu-card p-8">
      <p className="text-sm uppercase tracking-[0.3em] text-slate-500">
        Upload Page
      </p>
      <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight text-slate-800 md:text-5xl">
        Detect dataset bias before AI deployment.
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-slate-600">
        Upload a CSV with <code>name</code>, <code>gender</code>, and{" "}
        <code>selected</code> to generate fairness metrics, a real-time bias
        score, Gemini explanation, and a before-vs-after improvement simulation.
      </p>

      <div className="mt-8 rounded-[32px] bg-white/45 p-6 shadow-inner">
        <label
          htmlFor="dataset"
          className="flex cursor-pointer flex-col items-center justify-center rounded-[28px] border border-dashed border-slate-300 px-6 py-10 text-center transition hover:border-slate-400"
        >
          <span className="text-lg font-medium text-slate-700">
            {file ? file.name : "Choose your CSV dataset"}
          </span>
          <span className="mt-2 text-sm text-slate-500">
            Expected columns: name, gender (M/F), selected (1/0)
          </span>
        </label>
        <input
          id="dataset"
          type="file"
          accept=".csv"
          className="hidden"
          onChange={onFileChange}
        />

        <button
          type="button"
          onClick={onSubmit}
          disabled={!file || loading}
          className="neu-button mt-6 w-full rounded-2xl px-6 py-4 text-base font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Analyzing dataset..." : "Analyze Bias"}
        </button>

        {error ? (
          <div className="mt-4 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}
      </div>
    </section>

    <aside className="space-y-6">
      <div className="neu-card p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
          Demo-Ready Flow
        </p>
        <div className="mt-4 space-y-4 text-slate-600">
          <p>1. Upload dataset CSV</p>
          <p>2. Detect gender bias and fairness disparity</p>
          <p>3. Explain findings with Gemini</p>
          <p>4. Simulate an auto-fix and compare before vs after</p>
        </div>
      </div>

      <div className="neu-card p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-slate-500">
          Sample Data
        </p>
        <pre className="mt-4 overflow-auto rounded-[24px] bg-slate-900/90 p-5 text-sm text-slate-100">
          {sampleCsv}
        </pre>
      </div>
    </aside>
  </div>
);

export default UploadPanel;
