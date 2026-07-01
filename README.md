# LinguaAcademia — Intelligent Customer Service Assistant

An AI-powered customer service assistant for a language academy simulated named Lingua Academia built on n8n Cloud. It answers frequent questions automatically using RAG over business documents, escalates to human support when it cannot answer, and exposes a statistics dashboard.


## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Services & Credentials Setup](#services--credentials-setup)
5. [n8n Workflows Setup](#n8n-workflows-setup)
6. [RAG — Loading Business Documents](#rag--loading-business-documents)
7. [Frontend Deployment](#frontend-deployment)
8. [How the Escalation Works](#how-the-escalation-works)
9. [Statistics Dashboard](#statistics-dashboard)
10. [Google Sheets Structure](#google-sheets-structure)
11. [Delivery Checklist](#delivery-checklist)

---

## Architecture Overview

```text
Telegram Bot                         Web Contact Form
(Telegram Trigger)                   (Webhook POST)
        │                                     │
        ▼                                     ▼
Normalize — Telegram                 Normalize — Web
(Set node)                           (Set node)
        │                                     │
        └───────────────┬─────────────────────┘
                         ▼
              Save to Google Sheets (log)
                         │
                         ▼
        AI Agent (LinguaAcademia)
        gpt-4.1-mini · temperature 0.1
        + Pinecone RAG tool "Lingua"
        + Window Memory (last 10 turns, keyed by user id/email)
                         │
                         ▼
              If: canal == "web" ?
              ┌──────────┴──────────┐
          YES │                     │ NO
              ▼                     ▼
    Reply — Webhook (Web)    Reply — Telegram
              │                     │
              └──────────┬──────────┘
                         ▼
        Route: does the answer contain
        "Esa información no la tengo disponible"?
                         │
                    YES  ▼
              Send Escalation Email
              (Gmail → support team)
```


**RAG Ingestion Pipeline:**

```text
Google Drive folder "n8n"
        │  (Google Drive Trigger — event: File Created, polling every minute)
        ▼
Download file (by ID)
        │
        ▼
Pinecone Vector Store (insert)
index: prueba · namespace: namespace-prueba
        ▲                        ▲
        │                        │
Embeddings OpenAI        Default Data Loader (binary)
(dimensions: 512)                │
                                  ▼
                          Token Splitter
                          chunk: 500 tokens / overlap: 50
```



---

## Project Structure

```
.
├── n8n/                                        # Exported n8n workflows
│   ├── LinguaAcademia - Agent AI.json           # Main agent (Telegram + Web)
│   ├── LinguaAcademia - Rag.json                # RAG document ingestion
│   └── LinguaAcademia - statistics.json         # Statistics API
├── frontend/
│   ├── form/                                    # Customer-facing contact form
│   │   ├── index.html
│   │   ├── script.js
│   │   └── styles.css
│   └── statics/                                 # Statistics dashboard
│       ├── states.html
│       ├── states.js
│       └── states.css
├── RAG files/                                   # Business documents vectorized into Pinecone
│   ├── HORARIOS, PRECIOS E INSCRIPCIONES.docx
│   ├── INFORMACIÓN GENERAL.docx
│   └── POLÍTICAS INSTITUCIONALES Y CONVIVENCIA.docx
└── README.md
```

---

## Prerequisites

| Service | Purpose | Free Tier |
|---|---|---|
| n8n Cloud | Workflow automation | Yes (starter) |
| OpenAI API | gpt-4.1-mini + text-embedding-3-small | Pay-per-use |
| Pinecone | Vector database for RAG | Yes |
| Google Drive | Business document storage | Yes |
| Google Sheets | Query log | Yes |
| Gmail | Escalation emails | Yes |
| Telegram | Chat channel | Yes |

---

## Services & Credentials Setup

All credentials are managed exclusively through **n8n → Settings → Credentials**. No environment variables or hardcoded secrets are used.

| Credential name in n8n | Type | Used in workflow |
|------------------------|---|---|
| `Telegram account`     | Telegram API Token | Agent AI |
| `Google Sheets account` | Google OAuth2 | Agent AI, Stats |
| `Google Drive account` | Google OAuth2 | Rag Input |
| `OpenAI`               | OpenAI API Key | Agent AI, Rag Input |
| `Pinecone account`     | Pinecone API Key | Agent AI, Rag Input |
| `Gmail account`        | Gmail OAuth2 | Agent AI |

### Pinecone index configuration

Create the index at [pinecone.io](https://www.pinecone.io) before importing the workflows:

| Setting | Value |
|---|---|
| Index name | `prueba` |
| Namespace | `namespace-prueba` |
| Dimensions | **512** |
| Metric | `cosine` |

### Google Sheets

Create a spreadsheet with the first sheet named `Hoja 1`. The header row must be exactly:

```
canal | name | message | timestamp | email | id | update_id
```

---

## n8n Workflows Setup

### 1. Import the three workflows

Go to **n8n → Workflows → New → Import from file** and import each file:

| File | Workflow |
|---|---|
| `n8n/LinguaAcademia - Agent AI.json` | Main agent (Telegram + Web) |
| `n8n/LinguaAcademia - Rag.json` | RAG document ingestion |
| `n8n/LinguaAcademia - statistics.json` | Statistics API |

### 2. Assign credentials

After importing, open each node that shows a credential warning and select the matching credential from the dropdown.

### 3. Activate the workflows

| Workflow | Must be active |
|---|---|
| Agent AI | Yes — always on |
| Rag Input | Yes — always on |
| LinguaAcademia — Stats | Yes — always on |

### 4. Copy the Production Webhook URLs

After activating each workflow, open the Webhook node and copy the **Production URL** (never the test URL — it contains `/webhook-test/`).

| Webhook node | Path | Paste URL into |
|---|---|---|
| `Webhook (Web Form)` | `language-academy-web` | `frontend/form/script.js` → `WEBHOOK_URL` |
| `Webhook GET Stats` | `lingua-stats` | `frontend/statics/states.js` → `STATS_URL` |

---

## RAG — Loading Business Documents

The **Rag Input** workflow triggers automatically on every new file created in the Google Drive folder `n8n`.

### First-time load

1. Activate the **Rag Input** workflow
2. Delete all existing files from the `n8n` folder in Google Drive
3. Re-upload your business documents (PDF, DOCX, or TXT)
4. Each upload fires the pipeline automatically — no manual execution needed

### Adding new documents in the future

Upload any new file to `n8n`. The workflow handles chunking and vectorization automatically.

> **Note:** Everything uploaded to that folder gets vectorized into the same Pinecone index. Keep the folder exclusive to LinguaAcademia documents.

---

## Frontend Deployment

### 1. Set the webhook URLs

**`frontend/form/script.js`:** replace the value of `WEBHOOK_URL` with the **Webhook (Web Form)** Production URL.

**`frontend/statics/states.js`:** replace the value of `STATS_URL` with the **Webhook GET Stats** Production URL.

**Render:** Create a Static Site and point the root to the `frontend/` folder.

**Local:** Open `frontend/form/index.html` directly in the browser.

---

## How the Escalation Works

The agent detects when it cannot answer by checking if the output contains `"Esa información no la tengo disponible"`. When that happens the **Route: Escalate or Reply?** IF node:

1. Sends an HTML email via Gmail to the support address containing:
    - Channel (web / Telegram)
    - Customer name
    - Contact info (Telegram ID or Email depending on the channel)
    - Original question
2. The user receives a reply on their original channel letting them know their question was forwarded and a human will follow up soon. (The 24-business-hour SLA is only stated in the internal email to the support team, not to the customer.)

---

## Statistics Dashboard

Open `frontend/statics/states.html` in the browser. It calls the Stats webhook and displays:

| Metric | Description |
|---|---|
| Total Messages | Count of all rows with a valid `canal` value |
| Channels Tracked | Number of distinct channels |
| Messages by Channel | Horizontal bar chart (web, telegram, …) |
| Messages per Day | Horizontal bar chart grouped by `YYYY-MM-DD` |

The stats workflow reads Google Sheets → aggregates all rows with the **Aggregate** node → calculates totals in a Code node → responds with JSON. Charts are rendered with pure CSS — no external libraries.

---

## Google Sheets Structure

| Column | Source | Example |
|---|---|---|
| `canal` | Normalize node | `web` / `Telegram` |
| `name` | Form input / Telegram `first_name` | `Juan Pérez` |
| `message` | Form input / Telegram `text` | `¿Cuánto cuesta el curso?` |
| `timestamp` | `$now` / form ISO string | `2026-04-20T15:20:01.233Z` |
| `email` | Web form only | `juan@mail.com` |
| `id` | Telegram user ID only | `123456789` |
| `update_id` | Telegram only | `987654321` |

---

## Delivery Checklist

- [x] Telegram bot receives and answers messages automatically
- [x] Web form (`index.html`) sends queries via POST to the n8n webhook
- [x] All queries logged to Google Sheets before AI processing
- [x] AI Agent answers academy-specific questions exclusively from Pinecone RAG documents (general English-learning questions may use the model's own knowledge)
- [x] Escalation email fires when the agent cannot answer
- [x] Escalation email includes the original question and customer contact
- [x] RAG pipeline: Google Drive Trigger → Download → chunk (500/50) → Pinecone (512 dims)
- [x] Conversation memory — window buffer, last 10 turns
- [x] Temperature set to 0.1
- [x] Assistant framed as part of a Colombian academy in the system prompt
- [x] All credentials managed via n8n Credential Manager — no hardcoded secrets
- [x] Frontend separated into `index.html`, `styles.css`, `script.js`
- [x] Statistics dashboard with messages by channel and by day
- [x] Charts rendered with pure CSS — no external libraries
- [x] No external SDKs — only native n8n nodes
- [x] README written in English