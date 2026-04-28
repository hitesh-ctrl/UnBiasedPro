const API_BASE_URL = import.meta.env.VITE_API_URL || "";

const postJson = async (path, body) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
};

export const uploadDataset = async (file) => {
  const formData = new FormData();
  formData.append("dataset", file);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Upload failed.");
  }

  return data;
};

export const analyzeDataset = (rows) => postJson("/analyze", { rows });

export const explainDataset = (analysis) => postJson("/explain", { analysis });

export const simulateFix = (rows, targetFemaleRate) =>
  postJson("/simulate-fix", { rows, targetFemaleRate });
