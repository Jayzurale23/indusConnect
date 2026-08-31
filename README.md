# IndusConnect 

This workspace contains a dairy enterprise operating system with:

- A React + Vite + Express frontend for the business dashboard and transactions
- A FastAPI backend under the `dairyPulse` folder for data, analytics, and API services
- Dairy MSME workflows covering invoices, purchases, production, inventory, expenses, reporting, and consent management

## Project Overview

IndusConnect is a full-stack digital platform designed to help small and rural dairy-processing businesses move from manual record keeping and reactive decision-making to data-driven operations, forecasting, risk monitoring, and explainable business recommendations.

The platform connects day-to-day business activities such as sales, purchases, production, inventory, and historical records with an analytics and intelligence layer that provides demand forecasting, raw-material price intelligence, inventory risk detection, procurement recommendations, order feasibility analysis, what-if analysis, anomaly detection, business-health scoring, credit readiness, and scheme matching.

## 🎯 Objectives

IndusConnect is built to achieve the following objectives:

- Digitize routine dairy business operations.

- Maintain structured records for sales, purchases, production, and inventory.

- Track inventory through transaction-based stock movements.

- Use historical data for business analysis and forecasting.

- Detect inventory and procurement risks before they affect production.

- Help owners evaluate whether customer orders are operationally and economically feasible.

- Provide scenario-based "what-if" analysis for changing business conditions.

- Detect unusual business observations through statistical anomaly detection.

- Provide a consolidated business-health score.

- Estimate business credit readiness from operational evidence.

- Match business profiles with potentially relevant schemes using criteria-based rules.

- Convert analytical outputs into explainable, actionable recommendations.

### Included capabilities

- Dashboard overview and business summaries
- Invoice management
- Purchase tracking
- Production records
- Inventory and raw material flow
- Expense monitoring
- Reports and analytics
- Data imports and document handling
- Trust and consent workflows
- AI-assisted features when a Gemini API key is configured

### Strengths of the Project

- Full-stack implementation instead of an isolated analytics prototype.

- Operational data and analytics are connected.

- Transaction-based inventory tracking.

- Historical records support analytical growth over time.

- Decision-support features are explainable.

- Critical operational risks can be surfaced before failure occurs.

- Combines operational, analytical, and finance-readiness use cases.

- Modular analytics architecture allows additional decision modules to be added later.

- Suitable for the operational realities of small dairy businesses.
---

## Repository Structure

```text
indusconnect/
├── README.md
├── index.html
├── metadata.json
├── package.json
├── postcss.config.js
├── server.ts
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── api.ts
│   ├── App.tsx
│   ├── main.tsx
│   ├── types.ts
│   ├── components/
│   └── utils/
├── data/
│   └── dairypulse_db.json
└── dairyPulse/
    ├── README.md
    ├── requirements.txt
    ├── docker-compose.yml
    ├── alembic/
    ├── app/
    └── docs/
```

---

## Frontend App (root project)

The root project is a Node/TypeScript application that serves the web UI and supports local API logic.

### Prerequisites

- Node.js 18+
- npm

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run dev
```

This starts the Vite/Express app locally, typically on port 3000.

### Production build

```bash
npm run build
```

### Start built app

```bash
npm run start
```

---

## Backend API (dairyPulse)

The backend is a FastAPI application for the dairy operations platform.

### Prerequisites

- Python 3.10+
- Docker (for PostgreSQL in local development)

### Setup

From the `dairyPulse` folder:

```bash
python -m venv venv
source venv/bin/activate
# Windows: .\venv\Scripts\activate
pip install -r requirements.txt
```

### Start PostgreSQL with Docker

```bash
docker-compose up -d
```

### Run migrations

```bash
alembic upgrade head
```

### Seed demo data

```bash
python -m app.seed
```

### Start the API server

```bash
uvicorn app.main:app --reload
```

The API documentation is available at:

- http://127.0.0.1:8000/docs

---

## Configuration Notes

### Environment variables

The root app may use environment variables such as:

- `GEMINI_API_KEY` for AI-related features
- `JWT_SECRET` for token signing if needed

The backend app can also use settings from its configuration module under `dairyPulse/app/core/config.py`.

---

## Common Usage

1. Start the frontend from the workspace root.
2. Start the backend from the `dairyPulse` folder if you want full API functionality.
3. Sign in using the included demo account or create your own data set.
4. Use the dashboard to manage deals, stock, procurement, and reporting.

---

## Notes

- The root app is the main user-facing interface.
- The `dairyPulse` folder contains the deeper backend logic and schema-driven API.
- There is already a separate backend README in [dairyPulse/README.md](dairyPulse/README.md) with more implementation-specific setup details.

---

## License

This project is provided for local development and demonstration purposes.
