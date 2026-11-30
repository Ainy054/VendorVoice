# ThelaTally

**Your shop's hisaab, just say it.** A voice-first daily business notebook prototype for vegetable sellers, fruit vendors and small roadside shops in India.

## What it does

- Record purchases, sales, expenses and spoiled stock.
- Use browser speech recognition (Hindi locale by default) or type a transaction.
- Review extracted fields before saving.
- Persist transactions in SQLite, so entries survive page refreshes and container restarts.
- View daily sales, purchases, expenses and a clearly labelled estimated net figure.
- Track available stock from purchases, sales and waste entries.
- Ask quick questions and hear the answer using browser text-to-speech.

## Demo flow

1. Add: `I bought 20 kg tomatoes for 400 rupees`.
2. Review the transaction type, item, quantity and amount, then save.
3. Add: `I sold 12 kg tomatoes for 360 rupees`.
4. Add an expense: `I spent 50 rupees on transport`.
5. Check stock (8 kg) and today's summary.

The parser is intentionally lightweight and should be treated as a prototype. Always review fields before saving. The net figure is **sales − purchases − expenses** for the selected day; it is not formal accounting profit or cost-of-goods-sold accounting. Waste quantity reduces stock, while the waste amount is informational and is not included in the estimated net calculation.

## Requirements

- Docker + Docker Compose (recommended), or Python 3.10+.
- A modern browser. Voice input availability depends on browser support, permissions and network connection. Typed entry remains available if speech recognition is unavailable.

## Run with Docker

```bash
cp .env.example .env
docker compose up --build
```

Open <http://localhost:3000>. The Compose file exposes port 3000 and stores SQLite data in a named Docker volume.

## Run locally without Docker

```bash
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

Open <http://localhost:3000>.

## Configuration

Copy `.env.example` to `.env`. Available variables:

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Local app port | `3000` |
| `FLASK_DEBUG` | Flask debug mode for local development only | `false` |
| `DATABASE_PATH` | SQLite file path | `data/thelatally.db` |

Do not commit `.env` or secrets. No paid API key is required for the current prototype.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/transactions?date=YYYY-MM-DD` | List transactions for a day |
| POST | `/api/transactions` | Validate and save a transaction |
| GET | `/api/summary?date=YYYY-MM-DD` | Daily totals |
| GET | `/api/stock` | Current estimated stock |

Example POST body:

```json
{
  "kind": "purchase",
  "item": "tomatoes",
  "quantity": 20,
  "unit": "kg",
  "amount": 400,
  "note": "morning market"
}
```

## Tests

```bash
python -m unittest discover -s tests -v
```

## Architecture

```text
Browser UI
  ├── SpeechRecognition API / typed fallback
  ├── Transaction parser + review-before-save
  └── Dashboard, history, quick answers
             │ HTTP JSON
             ▼
        Flask REST API
             │
             ▼
        SQLite database
```

## Current limitations and next steps

- Speech recognition is provided by the browser, not a dedicated multilingual transcription service. Hindi recognition quality varies by device/browser; language selection and robust code-switching are future work.
- The prototype parser supports a small vocabulary and common sentence patterns. It is not a general natural-language understanding model.
- Data is stored locally in one SQLite database. It is not cloud-synced, multi-user, or backed up automatically.
- Financial figures are operational estimates, not tax, inventory valuation or accounting advice.

## Competition prototype

Built as a focused end-to-end demonstration of one core livelihood workflow: speak/type a transaction → review → save → update stock and daily summary. The codebase includes the app, API, database layer, tests, Docker setup, environment example and documentation.


## Repository layout

```text
.
├── app.py                 # Flask application and JSON API
├── database.py            # SQLite persistence and business calculations
├── index.html             # Responsive application interface
├── static/
│   ├── app.js             # Voice capture, parsing, API calls and UI updates
│   └── styles.css         # Responsive visual system
├── tests/
│   └── test_database.py   # Database and calculation tests
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
├── .env.example
└── README.md
```

## Security and privacy notes

- The current version has no user accounts or remote data transfer; it is intended for a single local demonstration.
- Do not expose this prototype publicly with real vendor financial data without adding authentication, HTTPS, access controls, backups and a privacy notice.
- The Flask API validates required fields and numeric ranges, but this is not a production security review.
- `.env` is ignored by Git. Only commit `.env.example`, which contains non-secret defaults.

## Contributing

1. Create a branch for your change.
2. Keep transaction calculations covered by tests.
3. Run `python -m unittest discover -s tests -v`.
4. Update this README when setup steps or API behavior change.
