# AI Platform — Starter v0.1

A responsive AI chat starter: React + TypeScript + Vite frontend, FastAPI backend,
SQLite-ready configuration, and a hybrid provider layer (Gemini, Ollama, OpenAI-compatible).

## Requirements
- Windows 10/11 or macOS/Linux
- Python 3.10+
- Node.js 20+
- Optional: Ollama for local models
- Optional: Gemini API key (check current Google AI Studio availability and quotas)

## 1. Start the backend (Windows PowerShell)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

On macOS/Linux:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## 2. Start the frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```
Open the URL printed by Vite, usually http://localhost:5173.

## 3. Enable an AI provider
Edit `backend/.env`.

### Gemini
Set `AI_PROVIDER=gemini` and `GEMINI_API_KEY=...`.
The model name is configurable with `GEMINI_MODEL`. Check the provider's current model names,
regional availability, and free quota before use.

### Ollama (local)
Install Ollama separately, download a model that fits your device, then set:
`AI_PROVIDER=ollama`, `OLLAMA_MODEL=<your-installed-model>`.
Default endpoint: `http://127.0.0.1:11434`.

### OpenAI-compatible endpoint
Set `AI_PROVIDER=openai_compatible`, `OPENAI_BASE_URL`, `OPENAI_API_KEY`, and `OPENAI_MODEL`.
This can connect to a compatible service you are authorized to use.

**Important:** Never put provider API keys in frontend files or commit `.env`.

## 4. Phone testing on the same Wi-Fi
1. Start backend with `--host 0.0.0.0`.
2. Start Vite with `--host 0.0.0.0`.
3. Find your laptop's LAN IPv4 address using `ipconfig`.
4. On the phone, open `http://LAPTOP_IP:5173`.
5. If Windows Firewall asks, allow access on your private network.
6. Set `VITE_API_URL=http://LAPTOP_IP:8000` in `frontend/.env.local`, then restart Vite.

Phone and laptop must be on the same trusted Wi-Fi. Do not expose the development server directly to the public internet.

## Current scope
Included: responsive chat UI, message sending, provider abstraction, basic health endpoint, environment-based configuration.
Not yet included: login, persistent conversation history, file upload, image understanding, voice, web search, projects, memory, production deployment, Android packaging.

## Roadmap
1. Verify UI and backend run locally.
2. Connect one provider and test real responses.
3. Add streaming and SQLite conversation history.
4. Add accounts, projects, file storage and permissions.
5. Add safe tool execution, search, vision and voice.
6. Package Android with Capacitor after the web app is stable.
