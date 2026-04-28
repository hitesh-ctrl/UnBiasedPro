# Unbiased AI Decision System

Hackathon-ready MVP for detecting gender bias in tabular selection datasets before AI deployment.

## Stack

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express.js
- AI Integration: Google Gemini API

## Folder Structure

```text
Unbiased/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
└── sample-data.csv
```

## Features

- CSV dataset upload with `name`, `gender`, `selected`
- Bias detection engine with male/female counts, selection rates, disparity, and risk meter
- Gemini-based fairness explanation and recommendations
- Auto-fix simulation to move the minority group toward parity
- Before vs After bias visualization
- Real-time what-if simulator for female selection rate
- Neumorphism-inspired dashboard UI

## Environment Variables

### Frontend

Copy [client/.env.example](/Users/hiteshvenu/Unbiased/client/.env.example) to `client/.env`.

```bash
VITE_API_URL=
```

### Backend

Copy [server/.env.example](/Users/hiteshvenu/Unbiased/server/.env.example) to `server/.env`.

```bash
PORT=5050
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=
GEMINI_MODEL=gemini-flash-latest
```

Notes:

- `GEMINI_API_KEY` enables Gemini explanations. Without it, the app uses a built-in fallback explanation so the demo still works.

## Local Setup

### 1. Install dependencies

```bash
cd /Users/hiteshvenu/Unbiased/client && npm install
cd /Users/hiteshvenu/Unbiased/server && npm install
```

### 2. Run backend

```bash
cd /Users/hiteshvenu/Unbiased/server
npm run dev
```

### 3. Run frontend

```bash
cd /Users/hiteshvenu/Unbiased/client
npm run dev
```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:5050`.

## Sample CSV

Use [sample-data.csv](/Users/hiteshvenu/Unbiased/sample-data.csv) for a quick demo upload.
