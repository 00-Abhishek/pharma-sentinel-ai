# System Architecture Documentation

## 1. Directory Structure

```
.
├── backend/
│   ├── app/
│   │   ├── api/v1/        # FastAPI REST endpoints
│   │   ├── core/          # Config, logging, DB engine
│   │   ├── langgraph/     # State machine workflow & nodes
│   │   ├── models/        # SQLAlchemy database models
│   │   ├── repositories/  # Data access layer
│   │   ├── schemas/       # Pydantic v2 schemas
│   │   ├── services/      # Business logic & parsers
│   │   └── utils/         # Sanitizer helpers
│   ├── scripts/           # DB seeding scripts
│   ├── tests/             # Pytest test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # React components (DualPanel, Form, Copilot, RiskCard)
│   │   ├── layouts/       # MainLayout
│   │   ├── pages/         # Dashboard, List, Detail pages
│   │   ├── redux/         # Redux Toolkit slices & store
│   │   ├── services/      # Axios API clients
│   │   └── types/         # TypeScript definitions
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker/
│   └── docker-compose.yml
├── docs/
│   ├── ARCHITECTURE.md
│   └── DEMO_WALKTHROUGH.md
└── docker-compose.yml
```

## 2. Database ERD & Entities

1. `complaints`: Primary quality records (tracking_number, product_name, batch_number, defect_category, description, status, priority, severity).
2. `risk_assessments`: FDA risk evaluations (patient_safety_risk, fda_reportable, far_required, overall_risk_score, severity_reasoning, containment_plan).
3. `uploaded_documents`: Original file storage metadata and extracted text summaries.
4. `conversation_history`: Chat session memory logs.
5. `audit_logs`: Immutable audit trails.
