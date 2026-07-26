# 🏥 Pharma Sentinel AI Copilot

> **Enterprise FDA 21 CFR Part 211 Quality Complaint Engine & Automated Document Intake Assistant**

Developed by **[Abhishek Pal](https://github.com/00-Abhishek)** • [![GitHub](https://img.shields.io/badge/GitHub-00--Abhishek-blue?style=flat&logo=github)](https://github.com/00-Abhishek)

---

## 🌟 Overview

**Pharma Sentinel AI Copilot** is a state-of-the-art, enterprise-grade pharmaceutical quality assurance web application designed for automated complaint intake, multi-format document text extraction (PDF, DOCX, TXT, EML), real-time form auto-population, FDA 21 CFR Part 211 risk scoring, and multi-turn conversational AI assistance.

Built with a modern full-stack architecture, it supports **On-Device local LLMs** (Ollama: `gemma4:2b`, `gemma4:31b`, `qwen2.5-coder`) for zero-data-leakage offline deployments, **Cloud Groq API**, and an **On-Device Deterministic Rule Engine**.

---

## 👨‍💻 Developer & Author

- **Developer**: **Abhishek Pal**
- **GitHub**: [https://github.com/00-Abhishek](https://github.com/00-Abhishek)
- **License**: MIT License

---

## ✨ Key Features

- 📄 **Multi-Format Document Extraction**: Upload PDF, DOCX, TXT, or EML files; extracts batch/lot numbers, expiration dates, customer details, defect categories, and descriptions automatically.
- ⚡ **Real-Time Form Auto-Population**: Extracted fields instantly populate the 14-field FDA complaint intake form with animated field highlights.
- 🧠 **LangGraph Multi-Agent Orchestration**: State-machine workflow engine managing Intent Detection, Field Extraction, Schema Validation, FDA Risk Scoring, and Response Generation.
- 🛡️ **FDA 21 CFR Part 211 Risk Engine**: Automated severity assessment (`CRITICAL`, `MAJOR`, `MINOR`), priority tagging (`P1_CRITICAL` to `P4_LOW`), 24-hour Field Alert Report (FAR) compliance triggers, and CAPA recommendations.
- 💻 **Flexible LLM Provider Support**:
  - **On-Device Local Models** via Ollama (`gemma4:2b`, `gemma4:31b`, `qwen2.5-coder`) with `keep_alive: 30m` optimization for instant local responses.
  - **Cloud Groq Models** (`llama-3.3-70b-versatile`, `gemma2-9b-it`).
  - **On-Device Deterministic Rule Engine** (0-dependency fallback).
- 💬 **Multi-Turn Conversational Q&A**: Chat directly with local/cloud LLMs while passing full document context so the model can summarize, explain, or answer questions about the complaint.
- 📊 **Complaints Management Dashboard**: Searchable, filterable complaint records, status updates (`PENDING_TRIAGE`, `UNDER_INVESTIGATION`, `RESOLVED`), and detailed complaint view.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([User / QA Analyst]) -->|Upload PDF / Chat| Frontend[React 19 + TypeScript + Redux Toolkit]
    Frontend -->|HTTP API / REST| FastAPI[FastAPI Backend Engine]
    FastAPI -->|Extract Text| DocumentParser[Document Parser Service (pdfplumber/docx/eml)]
    FastAPI -->|Invoke Pipeline| LangGraph[LangGraph Multi-Agent Engine]
    
    subgraph LangGraph Multi-Agent Graph
        N1[1. Intent Detector] --> N2[2. Document Extractor]
        N2 --> N3[3. Schema Validator]
        N3 --> N4[4. FDA Risk Assessor]
        N4 --> N5[5. Assistant Response Generator]
    end
    
    LangGraph -->|Direct LLM Stream| Providers{LLM Provider}
    Providers -->|Local On-Device| Ollama[Ollama HTTP / host.docker.internal:11434]
    Providers -->|Cloud API| Groq[Cloud Groq API]
    Providers -->|Offline Fallback| RuleEngine[Deterministic Rule Engine]
    
    FastAPI -->|Persist History & Records| Postgres[(PostgreSQL 15 Database)]
```

---

## 🚀 Quick Start (One-Command Docker Setup)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Ollama](https://ollama.com/) (Optional, for local LLMs: `ollama pull gemma4:2b`)

### Run full stack in Docker:

```bash
# 1. Clone repository
git clone https://github.com/00-Abhishek/agentic-awesome-skills.git
cd agentic-awesome-skills

# 2. Start full stack with Docker Compose
docker compose up --build
```

### Access Ports:
- **Frontend Dashboard**: [http://localhost:5173](http://localhost:5173)
- **Backend FastAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **PostgreSQL Database**: `localhost:5432` (`pharma_complaints`)

---

## 💻 Tech Stack

### Frontend
- **Framework**: React 19 + Vite + TypeScript
- **State Management**: Redux Toolkit + React-Redux
- **Form Validation**: React Hook Form + Zod Schema Resolver
- **Styling & Motion**: TailwindCSS + Framer Motion + Lucide Icons

### Backend
- **Framework**: FastAPI (Python 3.11)
- **AI Agent Orchestration**: LangGraph + LangChain
- **ORM & Database**: SQLAlchemy 2.0 + AsyncPG / Psycopg2 + PostgreSQL 15
- **Document Parsing**: `pdfplumber`, `pypdf`, `python-docx`, `httpx`

---

## 📜 License & Author

Created by **[Abhishek Pal](https://github.com/00-Abhishek)**  
GitHub: [https://github.com/00-Abhishek](https://github.00-Abhishek)
