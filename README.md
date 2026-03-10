# Flirt Finder

Upload a Messenger/Instagram chat export (HTML) and get an AI-powered flirting analysis. One repo: React frontend + NestJS API, ready to deploy on [Render](https://render.com).

## Local development

1. **Install (root + client + server)**

   ```bash
   npm run install:all
   ```

2. **Run both apps**

   - Option A – one terminal each:
     - `npm run dev:client` (Vite on port 5173)
     - `npm run dev:server` (Nest on port 10000)
   - Option B – single command:
     - `npm run dev` (requires `concurrently` from root `npm install`)

3. **Use the app**

   - Open http://localhost:5173
   - Set the client to talk to the API: in `client/src/components/FileUpload.tsx`, `fetch('/process')` works when the frontend is proxied to the API, or point it to `http://localhost:10000/process` for separate dev servers.

For a single process (production-like), build and run:

```bash
npm run build
npm start
```

Then open http://localhost:10000 (serves both UI and API).

## Deploy on Render

1. Push this repo to GitHub and connect it to Render.
2. Create a **Web Service**; Render can use the repo’s `render.yaml` or you can set:
   - **Build command:** `npm install && npm run build`
   - **Start command:** `npm start`
   - **Node version:** 18 or higher (set in Render or in `engines` in `package.json`).
3. Add environment variable:
   - `OPENAI_API_KEY` – your [OpenAI](https://platform.openai.com/api-keys) API key (used for the LLM).
   - Optional: `OPENAI_MODEL` – model name (default: `gpt-4o-mini`; e.g. `gpt-4o` for stronger analysis).
4. Deploy. The app will be served at the Render URL (same origin for API and frontend).

## Project layout

- `client/` – React + Vite frontend (upload UI, shows analysis).
- `server/` – NestJS API: `POST /process` accepts an HTML file, parses messages, calls the LLM, returns the analysis.
- `config/` – Root-level config (e.g. opener prompt); server uses `server/config/opener.txt` at runtime.
- `scripts/copy-client.js` – Copies the built client into `server/dist/public` so the server can serve the SPA.

## Notes

- The backend expects Facebook Messenger export HTML (specific DOM classes). Instagram export format may differ.
- The default “like” on Instagram is a heart; the system prompt tells the model not to over-interpret that as flirting.
