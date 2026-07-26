# 10-15 Minute Demonstration & Technical Walkthrough Guide
## AI-Powered Customer Complaint Management System for Pharmaceutical Manufacturing

### Executive Overview
This document provides a comprehensive technical walkthrough for demonstrating the **Pharma Quality Sentinel** application during a technical assessment or product demonstration.

---

## 1. System Architecture Overview (2 Minutes)

```
[ Dual-Panel React 19 Frontend ]
      │ (Axios REST + Redux Toolkit)
      ▼
[ FastAPI Backend Gateway ]
      ├── Layer 1: Document Processing Engine (PDF / DOCX / EML / TXT)
      ├── Layer 2: LangGraph Workflow Engine (Groq LLM gemma2-9b-it)
      │     └── State Machine: Intent → Extract → Validate → FDA Risk Assessment → DB Signal → Response
      ├── Layer 3: Service & Repository Layer (Clean Architecture)
      └── Layer 4: PostgreSQL Master Quality Database
```

### Key Architectural Highlights:
* **Clean Architecture Monorepo**: Decoupled `frontend/`, `backend/`, `docker/`, and `docs/`.
* **State Machine Driven AI**: Built using LangGraph to eliminate monolithic prompts, enforcing structured outputs, validation steps, and FDA severity classifications.
* **FDA 21 CFR Part 211 Compliance**: Automated evaluation of Field Alert Reports (FAR 24-hour rule) and Medical Device/Adverse Event Reporting (MDR).

---

## 2. Walkthrough Flow (10 Minutes)

### Step 1: Multi-Format Document Extraction (Document Dropzone)
1. Navigate to `http://localhost:5173`.
2. Drag and drop `docs/sample_complaint_batch_contamination.txt` or an email `.eml` file into the Right Panel (AI Copilot Dropzone).
3. **Observe**:
   - The multi-format parser extracts raw text and headers.
   - LangGraph runs `document_extractor_node` to extract `Product Name`, `Batch Number` (`BATCH-CIPRO-8842`), `Defect Category` (`Contamination`), and `Reporter Info`.
   - The Left Panel form automatically populates with zero user typing required.

### Step 2: Automated FDA Risk & CAPA Intelligence
1. Review the generated **FDA Patient Safety Risk Index** Card on the Right Panel:
   - **Safety Risk Tier**: `CRITICAL` (Score: `94.0 / 100`)
   - **FDA Reportability**: `FAR Required (24-Hour Alert)`
   - **Regulatory Impact**: Evaluated under FDA 21 CFR 211.160.
2. Review the **AI CAPA Recommendation**:
   - Immediate quarantine of batch `BATCH-CIPRO-8842`.
   - Root Cause Hypothesis: Filter degradation or peristaltic tubing wear during extended sterilization.

### Step 3: Natural Language Form & Complaint Manipulation
1. Type into the AI Copilot Chat Bar:
   > *"Update batch number to BATCH-CIPRO-9900 and change customer to Johns Hopkins Hospital"*
2. **Observe**:
   - LangGraph detects intent `EDIT_COMPLAINT`.
   - The Copilot updates form parameters in real-time.

### Step 4: Submission & Database Persistence
1. Click **Register Complaint** on the Left Panel.
2. **Observe**:
   - Toast notification confirms creation of tracking number `CMP-20260726-XXXX`.
   - Audit trail log is created in PostgreSQL `audit_logs` table.

### Step 5: Complaint Registry & Analytics Dashboard
1. Click **Complaint Records** in the navigation header.
2. Filter complaints by `CRITICAL` severity or search for `BATCH-CIPRO-8842`.
3. Click **View Details** to open the full compliance audit file, complete with event timeline.

---

## 3. Design Decisions & Technical Trade-offs (3 Minutes)

1. **Why LangGraph instead of single LLM prompt?**
   - Single prompts hallucinate schemas and fail validation under edge cases. LangGraph breaks down complex workflows into deterministic, testable state nodes with fallback safety rules.
2. **Why Redux Toolkit & React 19?**
   - Ensures real-time state synchronization between document upload extraction, AI copilot chat messages, and form input controls.
3. **Why PostgreSQL & SQLAlchemy 2.0 Repository Pattern?**
   - Decouples database interactions from business logic, allowing easy unit testing with SQLite in-memory databases (`pytest`).
