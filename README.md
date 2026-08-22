# TerritoryIQ — Sales Territory Optimization & Alignment

Frontend-only prototype for a pharmaceutical sales territory optimization product.
Built with **React + Vite + Tailwind CSS + Recharts + React Leaflet**. No backend,
no database, no real K-Means or MILP solver — everything runs on mock data and
simulated timers so the full workflow can be demoed end-to-end today, and wired
up to a real backend later without redesigning the UI.

---

## 1. Folder Structure

```
territoryiq/
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx           persistent left navigation
│   │   ├── Header.jsx            top bar (title + demo-mode badge)
│   │   ├── Layout.jsx            page shell: sidebar + header + stepper + outlet
│   │   ├── WorkflowStepper.jsx   9-stage reusable progress stepper
│   │   ├── PageHeader.jsx        page title/description/actions
│   │   ├── KPICard.jsx           metric card
│   │   ├── ChartCard.jsx         chart container card
│   │   ├── DataTable.jsx         generic table
│   │   ├── StatusBadge.jsx       pill badge (success/warning/danger/info)
│   │   ├── MapView.jsx           React Leaflet map wrapper
│   │   ├── UploadBox.jsx         drag-and-drop upload (simulated)
│   │   ├── ProgressCard.jsx      simulated multi-step progress (K-Means / MILP)
│   │   └── WeightSlider.jsx      labeled range slider
│   │
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── DataUpload.jsx
│   │   ├── DataPreprocessing.jsx
│   │   ├── RegionClustering.jsx       (K-Means step)
│   │   ├── BusinessRequirements.jsx
│   │   ├── Validation.jsx
│   │   ├── MILPConfiguration.jsx      (requirements → objectives/constraints)
│   │   ├── Optimization.jsx           (MILP run)
│   │   ├── OptimizedTerritories.jsx
│   │   └── ResultsInsights.jsx
│   │
│   ├── context/
│   │   └── WorkflowContext.jsx   global workflow state (React Context)
│   │
│   ├── data/
│   │   └── mockData.js           ALL mock data + mock generators live here
│   │
│   ├── App.jsx                   routes
│   ├── main.jsx                  entry point
│   └── index.css                 Tailwind v4 theme tokens + base styles
│
├── index.html
├── package.json
├── postcss.config.js
└── vite.config.js
```

---

## 2. Install

From inside the `territoryiq/` folder:

```bash
npm install
```

This installs: `react`, `react-dom`, `react-router-dom`, `recharts`,
`react-leaflet`, `leaflet`, `lucide-react`, and Tailwind CSS v4
(`tailwindcss`, `@tailwindcss/postcss`, `postcss`, `autoprefixer`) as dev
dependencies. All are already declared in `package.json` / `package-lock.json`,
so a single `npm install` is enough.

---

## 3. Run

```bash
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`).

```bash
npm run build      # production build → dist/
npm run preview    # preview the production build locally
```

---

## 4. How the workflow works

The app is one connected product built around a `WorkflowContext`
(`src/context/WorkflowContext.jsx`) that holds all workflow state:
`datasetLoaded`, `preprocessingComplete`, `selectedRegion`, `numTerritories`,
`clusterGenerated`/`clusters`, `businessRequirements`,
`requirementsValidated`, `milpConfigured`, `optimizationComplete`/
`optimizedTerritories`.

Each page reads/updates this shared state, so:

- The **sidebar** and **WorkflowStepper** show real completion status (green
  dot / checkmark) based on what the user has actually done.
- Pages **gate forward navigation** — e.g. you can't reach *Results & Insights*
  without first running the optimization; you can't clean data without a
  loaded dataset. Inline validation messages explain what's missing
  (e.g. *"Please load a dataset first."*, *"Objective weights must total
  100%."*).
- Clicking **"Use Demo Dataset"** sets `datasetLoaded = true` and immediately
  unlocks preprocessing.
- Clicking **"Generate Clusters"** runs a short simulated K-Means progress
  sequence, then calls `generateMockClusters()` from `mockData.js` to produce
  cluster cards + map points.
- Clicking **"Run Optimization"** runs a simulated MILP pipeline animation,
  then calls `generateOptimizedTerritories()` to produce the final
  territory table, map, and mock solver stats (explicitly labeled
  **DEMO / MOCK RESULT**).

The UI is careful to represent the real methodology accurately:
**K-Means** only creates the *initial geographical grouping* of HCPs (shown
on the Region & Clustering page, with an explicit explainer panel) — it does
**not** balance workload, travel, or Rx potential. That balancing/optimization
step is explicitly attributed to **MILP**, which takes the K-Means clusters
plus the business requirements and produces the final recommended alignment
(shown on the MILP Configuration and Optimized Territories pages).

---

## 5. Mock data vs. future backend integration

All mock data and mock "computation" lives in **`src/data/mockData.js`**,
so nothing is scattered across components. It's organized into clearly
commented sections:

| Section | Currently | Replace with |
|---|---|---|
| `HCP_DATA`, `SALES_REPS`, `CURRENT_TERRITORIES`, `DASHBOARD_KPIS` | Generated in-browser with a seeded PRNG | `GET /api/dataset` (or file upload parsing) |
| `DATA_QUALITY_SUMMARY`, `DATA_QUALITY_CHECKS` | Computed client-side from `HCP_DATA` | `POST /api/preprocessing/validate` |
| `generateMockClusters()` | Deterministic mock grouping (not real K-Means) | `POST /api/clustering/run` (real K-Means service) |
| `DEFAULT_BUSINESS_REQUIREMENTS` | Local state, editable in the UI | Sent as the request body to the MILP endpoint |
| `MOCK_SOLVER_RESULT`, `generateOptimizedTerritories()` | Simulated with `setTimeout`-based progress, not a real solver | `POST /api/optimization/run` (real MILP service) |
| `HCP_REASSIGNMENTS`, `BEFORE_AFTER_METRICS`, `EXECUTIVE_SUMMARY` | Static demo values | Derived from the real optimization response |

Because every page reads data through `mockData.js` exports and the
`WorkflowContext` actions (`runGenerateClusters()`, `runOptimization()`)
rather than inline literals, swapping the implementation later is a matter of:

1. Replacing the body of `generateMockClusters()` / `generateOptimizedTerritories()`
   (or the functions that call them inside `WorkflowContext.jsx`) with real
   `fetch`/`axios` calls to your K-Means and MILP endpoints.
2. Replacing the static arrays in `mockData.js` (`HCP_DATA`, `SALES_REPS`, etc.)
   with data loaded from your dataset upload / preprocessing API responses.
3. Keeping all component/page code as-is — no UI redesign required.

**Demo-mode indicators**: the sidebar footer, the header badge, and the
solver-statistics panel on the Optimization page all clearly mark values as
mock/demo, so this prototype is never mistaken for a connected system.

---

## 6. Notes

- No TypeScript, no backend, no auth, no external services — per scope.
- Map rendering uses OpenStreetMap tiles via React Leaflet; if map tiles
  can't load in a fully offline environment, the map container still renders
  with markers once tiles are reachable.
- Responsive down to tablet width; optimized primarily for laptop/desktop
  presentation.
