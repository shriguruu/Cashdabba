# CashDabba

Smart cash flow management for tiffin and catering businesses. CashDabba helps small food business owners track payments, forecast cash shortfalls, and make better financial decisions with AI-powered insights.

## Features

- **Dashboard** - Bank balance, net cash flow, days-to-zero countdown, weekly cash flow chart
- **Actions** - AI-ranked payment priorities with urgency scoring, one-tap pay/delay decisions
- **Insights** - Gemini-powered financial recommendations with severity levels and savings estimates
- **News** - RSS-fed industry signals (price updates, demand trends, festival alerts)
- **OCR** - Upload bank statements (JPEG/PNG/PDF) to auto-extract transactions via Tesseract
- **Entry Management** - CRUD for payables, receivables, and daily expenses with sliders for risk/importance/flexibility
- **Auth** - JWT-based login and registration

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, TailwindCSS, shadcn/ui, Recharts, Lucide Icons |
| Backend | FastAPI, SQLAlchemy, Pydantic |
| Database | SQLite (default, configurable) |
| AI | Google Gemini (insights generation) |
| OCR | Tesseract via pytesseract |
| Auth | JWT (python-jose + bcrypt) |

## Project Structure

```
cashdabba/
├── backend/
│   ├── main.py                 # FastAPI app entry point
│   ├── config.py               # Environment config
│   ├── routers/                # API route handlers
│   │   ├── auth.py             # Login & registration
│   │   ├── dashboard.py        # Summary & cashflow
│   │   ├── actions.py          # Payment decisions
│   │   ├── insights.py         # AI recommendations
│   │   ├── news.py             # RSS feed signals
│   │   ├── entries.py          # Payables/receivables/expenses
│   │   ├── ocr.py              # Bank statement upload
│   │   └── transactions.py     # Transaction history
│   ├── schemas/                # Pydantic models
│   ├── database/               # SQLAlchemy models, connection, seed
│   ├── services/               # Business logic & OCR parser
│   └── utils/                  # Auth utilities
├── frontend/
│   ├── app/                    # Next.js App Router pages
│   │   ├── login/              # Login page
│   │   ├── register/           # Registration (2-step form)
│   │   └── (app)/              # Auth-protected pages
│   │       ├── dashboard/
│   │       ├── actions/
│   │       ├── insights/
│   │       ├── news/
│   │       ├── entries/
│   │       └── transactions/
│   ├── components/             # Reusable UI components
│   └── lib/                    # API client & TypeScript types
└── .env.example
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- Tesseract OCR (for bank statement scanning)
- Google Gemini API key (for AI insights)

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
cp ../.env.example ../.env   # Edit with your keys
python main.py
```

The API starts at `http://localhost:8000`. On first run it creates the database and seeds demo data.

**Demo account:** `lakshmi@annapurna.in` / `password123`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Opens at `http://localhost:3000`. Set `NEXT_PUBLIC_API_URL` if the backend runs on a different host.

### Environment Variables

```env
DATABASE_URL=sqlite:///./cashdabba.db
JWT_SECRET_KEY=your-secret-key-change-in-production
GEMINI_API_KEY=your-gemini-api-key
TESSERACT_CMD=/usr/bin/tesseract       # or C:\Program Files\Tesseract-OCR\tesseract.exe on Windows
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | Authenticate user |
| POST | `/api/v1/auth/register` | Create new account |
| GET | `/api/v1/dashboard/summary` | Financial overview |
| GET | `/api/v1/dashboard/cashflow` | Cash flow projections |
| GET | `/api/v1/actions` | Ranked payment decisions |
| POST | `/api/v1/actions/{id}/action-taken` | Mark payment done |
| GET | `/api/v1/insights` | AI-generated insights |
| POST | `/api/v1/insights/refresh` | Regenerate insights |
| GET | `/api/v1/news` | Industry signals |
| GET/POST/PUT/DELETE | `/api/v1/entries/payables` | Manage payables |
| GET/POST/PUT/DELETE | `/api/v1/entries/receivables` | Manage receivables |
| GET/POST/PUT/DELETE | `/api/v1/entries/daily-expenses` | Manage expenses |
| POST | `/api/v1/ocr/upload` | Upload bank statement |
| GET | `/api/v1/transactions` | Transaction history |

## License

See [LICENSE](LICENSE) for details.
