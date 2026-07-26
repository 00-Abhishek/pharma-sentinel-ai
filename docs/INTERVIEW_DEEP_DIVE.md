# Comprehensive File-by-File Technical Guide & Interview Preparation Manual
## AI-Powered Customer Complaint Management System for Pharmaceutical Manufacturing

This document provides a detailed breakdown of **every file** in the codebase. It explains its exact purpose, architectural rationale, internal mechanism, and how to answer technical interview questions about it.

---

## 1. Root & Infrastructure Files

### `docker-compose.yml` (and `docker/docker-compose.yml`)
* **What it is**: Multi-container Docker orchestration manifest.
* **Why used**: Launches PostgreSQL 15, FastAPI Backend, and React 19 Frontend with a single command (`docker compose up --build`), guaranteeing uniform environments across development, testing, and production.
* **Key Mechanisms**:
  - `postgres`: Health check using `pg_isready -U postgres`.
  - `backend`: Waits for postgres `service_healthy` condition before executing DB seeds & starting Uvicorn.
  - `frontend`: Exposes Nginx static web server on port `5173`.
* **Interview Q&A**:
  - *Q: How do you ensure the backend doesn't crash on startup if PostgreSQL takes a few seconds to start?*
  - *A: We use Docker Compose `depends_on` with `condition: service_healthy` coupled with PostgreSQL's native `pg_isready` health check.*

### `README.md`
* **What it is**: Root documentation and quick start guide.
* **Why used**: Provides deployment commands, features list, local setup steps, and project overview.

---

## 2. Backend Files (`backend/`)

### `backend/requirements.txt`
* **What it is**: Dependency specification for Python.
* **Key Libraries**:
  - `fastapi`: High-performance asynchronous web framework built on Starlette and Pydantic.
  - `sqlalchemy`: ORM for database abstraction & SQL query building.
  - `alembic`: Database schema migration tool.
  - `langgraph` & `langchain-core`: State-machine workflow framework for AI execution nodes.
  - `pdfplumber`, `pypdf`, `python-docx`: Multi-format document text parsers.
  - `slowapi`: In-memory rate limiting middleware.

### `backend/Dockerfile`
* **What it is**: Container build instructions for the Python backend.
* **Why used**: Uses `python:3.11-slim` base image for a lightweight footprint, installs system libraries (`libpq-dev`), copies code, seeds initial database records, and launches Uvicorn.

---

### Backend Core (`backend/app/core/`)

#### `app/core/config.py`
* **What it is**: Centralized configuration management using Pydantic v2 `BaseSettings`.
* **Why used**: Enforces type-safe environment variables (Database credentials, Groq API keys, Ollama URL, CORS origins) with fallback defaults.
* **Interview Q&A**:
  - *Q: How do you prevent invalid config values from crashing the app deep in runtime?*
  - *A: Pydantic `BaseSettings` validates types and formats at application startup during the import phase, failing fast if mandatory values are missing.*

#### `app/core/database.py`
* **What it is**: SQLAlchemy 2.0 engine, SessionLocal factory, and `get_db` dependency generator.
* **Why used**: Manages database connection pooling (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`) and provides clean dependency injection for FastAPI endpoints (`db: Session = Depends(get_db)`).

#### `app/core/logging.py`
* **What it is**: Structured logger setup.
* **Why used**: Standardizes log formats with timestamps, log levels, and module names while filtering third-party noisy logs (e.g. Uvicorn access).

---

### Backend Models (`backend/app/models/`)

#### `app/models/complaint.py`
* **What it is**: SQLAlchemy ORM model for the `complaints` table.
* **Key Fields**: `id` (UUID string), `tracking_number` (indexed, unique), `product_name`, `batch_number`, `defect_category`, `status`, `severity`, `priority`, `confidence_score`.
* **Why used**: Serves as the central data contract for quality complaints under FDA 21 CFR Part 211 guidelines.

#### `app/models/risk_assessment.py`
* **What it is**: SQLAlchemy ORM model for the `risk_assessments` table (1-to-1 relationship with Complaint).
* **Key Fields**: `patient_safety_risk` (CRITICAL/HIGH/MEDIUM/LOW), `fda_reportable`, `far_required` (24-hour Field Alert Report), `mdr_required`, `overall_risk_score` (0-100 scale), `severity_reasoning`, `containment_plan`.

#### `app/models/document.py`
* **What it is**: SQLAlchemy ORM model for the `uploaded_documents` table.
* **Why used**: Stores file metadata, checksum SHA-256 (for tamper verification), and extracted text/JSON.

#### `app/models/conversation.py` & `app/models/audit.py`
* **What they are**: Models for `conversation_history` (chat session logs) and `audit_logs` (immutable event audit trails).

---

### Backend Repositories (`backend/app/repositories/`)

#### `app/repositories/base.py`
* **What it is**: Generic `BaseRepository[ModelType]` class using Python `Generic[T]` and `TypeVar`.
* **Why used**: Implements reusable CRUD operations (`get_by_id`, `get_all`, `create`, `update`, `delete`), eliminating duplicate data-access code across models.

#### `app/repositories/complaint_repository.py`
* **What it is**: Specialized repository for Complaint queries.
* **Key Capabilities**:
  - `get_by_id_with_relations()`: Uses SQLAlchemy `joinedload` to prevent N+1 query performance bugs.
  - `get_paginated()`: Implements dynamic multi-column search (`or_`), filtering by severity/status, and sorting.
  - `find_potential_duplicates()`: Checks for matching batch numbers to flag duplicate complaints.

---

### Backend Services (`backend/app/services/`)

#### `app/services/document_parser.py`
* **What it is**: Multi-format document text extraction service.
* **Supported Formats**:
  - **PDF**: Dual-layer parser using `pdfplumber` (table aware) with fallback to `pypdf`.
  - **DOCX**: `python-docx` paragraph extractor.
  - **EML**: Python standard library `email` parser extracting headers (From, Subject, Date) and body.
  - **TXT**: Plain text reader with UTF-8 encoding error replacement.

#### `app/services/local_llm_service.py`
* **What it is**: Dynamic On-Device LLM Auto-Detector.
* **Why used**: Scans local endpoints (Ollama at `http://localhost:11434/api/tags` and LM Studio at `http://localhost:1234/v1/models`) to automatically detect any newly installed local models on the user's computer.

#### `app/services/complaint_service.py`
* **What it is**: Core business logic layer.
* **Why used**: Coordinates Complaint creation, FDA risk assessment calculation, CAPA generation, audit log creation, and analytics summary metrics.

---

### Backend LangGraph AI Engine (`backend/app/langgraph/`)

#### `app/langgraph/state.py`
* **What it is**: `ComplaintGraphState` TypedDict definition.
* **Why used**: Maintains immutable state across graph execution nodes (user input, extracted JSON, risk score, assistant response, selected model/provider).

#### `app/langgraph/nodes.py`
* **What it is**: Modular state machine node functions:
  1. `intent_detector_node`: Classifies user intent (`LOG_COMPLAINT`, `EDIT_COMPLAINT`, `DOCUMENT_UPLOAD`).
  2. `document_extractor_node`: Extracts structured pharma metadata.
  3. `complaint_extractor_node`: Parses chat input into JSON fields.
  4. `schema_validator_node`: Validates mandatory field presence.
  5. `risk_assessment_node`: Computes FDA patient safety risk and severity tier.
  6. `database_updater_node`: Prepares database signals.
  7. `assistant_response_node`: Generates human-readable response.
* **Dynamic LLM Dispatcher (`get_llm`)**: Routes requests to Local Ollama, LM Studio, Groq Cloud, or deterministic rule fallback engine.

#### `app/langgraph/graph.py`
* **What it is**: Compiles `StateGraph(ComplaintGraphState)` with sequential execution edges ending at `END`.

---

### Backend API Routers (`backend/app/api/v1/`)

#### `app/api/v1/complaints.py`, `upload.py`, `chat.py`, `analytics.py`, `health.py`
* **What they are**: FastAPI route handlers converting HTTP requests to Pydantic schemas, calling services, and returning structured JSON responses.

#### `app/main.py`
* **What it is**: FastAPI application entrypoint. Configures CORS, `slowapi` rate limiting, global exception handlers, custom process time headers, and mounts API router.

---

## 3. Frontend Files (`frontend/`)

### `frontend/package.json` & `vite.config.ts`
* **What they are**: Node.js dependencies (React 19, Redux Toolkit, TailwindCSS, Axios, Lucide Icons, React Hook Form, Zod) and Vite bundler configuration with API proxying to port 8000.

### Redux State Management (`frontend/src/redux/`)
* `store.ts` & `hooks.ts`: Configures Redux store and typed `useAppDispatch` / `useAppSelector` hooks.
* `complaintSlice.ts`: Manages complaints list, active complaint detail, draft form data, and async thunks for API calls.
* `chatSlice.ts`: Manages chat messages feed, session ID, and **available local/cloud LLM models selection state**.
* `uploadSlice.ts`: Manages file upload progress and extracted document state.
* `themeSlice.ts`: Manages Light/Dark theme toggling.

### React Components (`frontend/src/components/`)
* `Header.tsx`: Navigation bar with system branding, status badges, and theme toggle.
* `DualPanel.tsx`: 2-column layout wrapper (Left: Complaint Intake Form, Right: AI Copilot).
* `ComplaintForm.tsx`: Form built with React Hook Form + Zod validation.
* `AICopilot.tsx`: Chat interface featuring **On-Device LLM Dropdown Selector**, message history, document dropzone, and risk cards.
* `DocumentDropzone.tsx`: Drag-and-drop file upload with progress bar.
* `RiskScoreCard.tsx` & `CAPARecommendationCard.tsx`: FDA risk gauge score and AI CAPA recommendation cards.
* `ComplaintTable.tsx`: Data grid with pagination, multi-column search, and severity badges.

---

## 4. Technical Interview Quick-Reference Summary

| Question Topic | Key Answer Points |
| :--- | :--- |
| **Architecture Pattern** | Clean Architecture (API Router → Service Layer → Repository Layer → Database Models). |
| **AI Reliability** | LangGraph state machine splits complex prompts into small, validatable nodes. On-Device LLM auto-detection + offline rule engine ensures 100% uptime even if API limits are hit. |
| **Pharma Regulatory Standards** | FDA 21 CFR Part 211 compliance logic evaluates Field Alert Reports (FAR 24-hour rule) and Medical Device/Adverse Event Reporting (MDR). |
| **Document Processing** | Multi-parser engine handles PDF, DOCX, EML, and TXT files, extracting metadata for instant form auto-population. |
