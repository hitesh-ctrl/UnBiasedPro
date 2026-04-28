import { useState } from "react";
import Dashboard from "./components/Dashboard";
import UploadPanel from "./components/UploadPanel";
import { analyzeDataset, explainDataset, simulateFix, uploadDataset } from "./lib/api";

const initialExplanation = {
  explanation: "",
  concerns: [],
  recommendations: [],
};

function App() {
  const [file, setFile] = useState(null);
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
    setError("");
    setDatasetRows([]);
    setAnalysis(null);
    setExplanation(initialExplanation);
    setSimulation(null);
    setWhatIfSimulation(null);
  };

  const handleFileChange = (event) => {
    setError("");
    setFile(event.target.files?.[0] || null);
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please choose a dataset before analyzing.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const uploadResponse = await uploadDataset(file);
      const rows = uploadResponse.rows;
      const { analysis: analysisData } = await analyzeDataset(rows);
      const [explanationData, simulationResponse] = await Promise.all([
        explainDataset(analysisData),
        simulateFix(rows),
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
    <div className="min-h-screen bg-[#dfe4ea] px-4 py-6 text-slate-800 md:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-slate-500">
              Fairness Analytics MVP
            </p>
            <p className="mt-2 text-lg text-slate-600">
              React + Express + Gemini powered bias detection
            </p>
          </div>
          <div className="hidden rounded-full bg-white/35 px-5 py-3 text-sm font-medium text-slate-600 shadow-[8px_8px_18px_#c7ccd1,-8px_-8px_18px_#f7fcff] md:block">
            Demo-ready React, Express, and Gemini workflow
          </div>
        </div>

        {page === "upload" ? (
          <UploadPanel
            file={file}
            onFileChange={handleFileChange}
            onSubmit={handleAnalyze}
            loading={loading}
            error={error}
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
          />
        )}
      </div>
    </div>
  );
}

export default App;
