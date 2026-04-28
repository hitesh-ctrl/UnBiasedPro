import { useState } from "react";
import Dashboard from "./components/Dashboard";
import UploadPanel from "./components/UploadPanel";
import { analyzeDataset, explainDataset, simulateFix, uploadDataset } from "./lib/api";

const initialExplanation = {
  explanation: "",
  concerns: [],
  recommendations: [],
  proxy_risks: [],
  regulatory_impact: []
};

const likelyGroupColumns = [
  "protected_group",
  "group",
  "demographic_group",
  "race",
  "ethnicity",
  "age_group",
  "disability_status",
  "veteran_status",
  "region",
  "gender",
];

const parseCsvHeaders = (text) =>
  text
    .split(/\r?\n/)[0]
    .split(",")
    .map((header) => header.trim().replace(/^"|"$/g, ""))
    .filter(Boolean);

const getDefaultGroupColumn = (headers) => {
  const normalized = new Map(headers.map((header) => [header.toLowerCase(), header]));

  return (
    likelyGroupColumns
      .map((column) => normalized.get(column))
      .find(Boolean) ||
    headers.find((header) => !["selected", "name", "id"].includes(header.toLowerCase())) ||
    ""
  );
};

function App() {
  const [file, setFile] = useState(null);
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [protectedAttribute, setProtectedAttribute] = useState("");
  const [domainContext, setDomainContext] = useState("Hiring / HR Classifier Network");
  const [page, setPage] = useState("upload");
  const [loading, setLoading] = useState(false);
  const [loadingWhatIf, setLoadingWhatIf] = useState(false);
  const [error, setError] = useState("");
  const [datasetRows, setDatasetRows] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [explanation, setExplanation] = useState(initialExplanation);
  const [simulation, setSimulation] = useState(null);
  const [whatIfSimulation, setWhatIfSimulation] = useState(null);

  const resetState = () => {
    setPage("upload");
    setFile(null);
    setCsvHeaders([]);
    setProtectedAttribute("");
    setError("");
    setDatasetRows([]);
    setAnalysis(null);
    setExplanation(initialExplanation);
    setSimulation(null);
    setWhatIfSimulation(null);
  };

  const handleFileChange = async (event) => {
    setError("");
    const nextFile = event.target.files?.[0] || null;
    setFile(nextFile);
    setCsvHeaders([]);
    setProtectedAttribute("");

    if (!nextFile) {
      return;
    }

    try {
      const text = await nextFile.slice(0, 4096).text();
      const headers = parseCsvHeaders(text);
      const groupColumn = getDefaultGroupColumn(headers);
      setCsvHeaders(headers);
      setProtectedAttribute(groupColumn);
    } catch {
      setError("Could not read CSV headers. Please check the file format.");
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please choose a dataset before analyzing.");
      return;
    }

    if (!protectedAttribute) {
      setError("Please choose the fairness group column to audit.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const uploadResponse = await uploadDataset(file);
      const rows = uploadResponse.rows;
      const { analysis: analysisData } = await analyzeDataset(
        rows,
        domainContext,
        protectedAttribute,
      );
      const [explanationData, simulationResponse] = await Promise.all([
        explainDataset(analysisData, domainContext),
        simulateFix(rows, undefined, protectedAttribute),
      ]);

      setDatasetRows(rows);
      setAnalysis(analysisData);
      setExplanation(explanationData);
      setSimulation(simulationResponse.simulation);
      setWhatIfSimulation(simulationResponse.simulation);
      setPage("dashboard");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 text-slate-800 md:px-8 lg:px-12 relative overflow-hidden">
      <div className="mx-auto max-w-[1400px] relative z-10">
        <header className="mb-10 flex items-center justify-between glass-panel rounded-3xl p-5 px-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 shadow-lg flex items-center justify-center text-white text-2xl font-bold brand-font">
              U
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-amber-600 font-bold mb-1">
                Unbiased AI Decision System
              </p>
              <h1 className="text-xl text-slate-900 font-black brand-font tracking-tight">
                Ensuring Fairness & Detecting Algorithmic Bias
              </h1>
            </div>
          </div>
          <div className="hidden lg:flex rounded-full bg-slate-100/50 px-5 py-2.5 text-sm font-semibold text-slate-600 border border-white shadow-sm">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Powered by Google Gemini 1.5 Pro
            </span>
          </div>
        </header>

        <main className="transition-all duration-500 ease-in-out">
          {page === "upload" ? (
            <UploadPanel
              file={file}
              onFileChange={handleFileChange}
              onSubmit={handleAnalyze}
              loading={loading}
              error={error}
              domainContext={domainContext}
              setDomainContext={setDomainContext}
              csvHeaders={csvHeaders}
              protectedAttribute={protectedAttribute}
              setProtectedAttribute={setProtectedAttribute}
            />
          ) : (
            <Dashboard
              datasetRows={datasetRows}
              analysis={analysis}
              explanation={explanation}
              simulation={simulation}
              onBack={resetState}
              loadingWhatIf={loadingWhatIf}
              setLoadingWhatIf={setLoadingWhatIf}
              setWhatIfSimulation={setWhatIfSimulation}
              whatIfSimulation={whatIfSimulation}
              domainContext={domainContext}
              protectedAttribute={protectedAttribute}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
