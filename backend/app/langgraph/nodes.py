import json
import re
from typing import Dict, Any, List, Optional
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from app.core.config import settings
from app.core.logging import logger
from app.langgraph.state import ComplaintGraphState


# ─────────────────────────────────────────────
# LLM FACTORY & HTTP CLIENTS
# ─────────────────────────────────────────────

class LLMResponse:
    def __init__(self, content: str):
        self.content = content


class OllamaLLM:
    """Robust 0-dependency Ollama client using httpx."""
    def __init__(self, base_url: str = "http://host.docker.internal:11434", model_name: str = "gemma4:31b", timeout: float = 180.0):
        self.base_url = base_url.rstrip("/")
        self.model_name = model_name
        self.timeout = timeout

    def invoke(self, messages):
        import httpx
        formatted = []
        for msg in messages:
            if hasattr(msg, "type"):
                role = "system" if msg.type == "system" else "user" if msg.type == "human" else "assistant"
                formatted.append({"role": role, "content": str(msg.content)})
            elif isinstance(msg, dict):
                formatted.append({"role": msg.get("role", "user"), "content": str(msg.get("content", ""))})

        url = f"{self.base_url}/api/chat"
        payload = {
            "model": self.model_name,
            "messages": formatted,
            "stream": False,
            "keep_alive": "30m",
            "options": {
                "temperature": 0.1,
                "num_ctx": 4096
            }
        }
        logger.info(f"[OllamaLLM] Calling Ollama API at {url} for model '{self.model_name}'...")
        with httpx.Client(timeout=self.timeout) as client:
            res = client.post(url, json=payload)
            res.raise_for_status()
            data = res.json()
            reply = data.get("message", {}).get("content", "")
            logger.info(f"[OllamaLLM] Successfully received {len(reply)} chars response.")
            return LLMResponse(reply)


class LMStudioLLM:
    """Robust 0-dependency LM Studio OpenAI-compatible client using httpx."""
    def __init__(self, base_url: str = "http://host.docker.internal:1234/v1", model_name: str = "local-model", timeout: float = 180.0):
        self.base_url = base_url.rstrip("/")
        self.model_name = model_name
        self.timeout = timeout

    def invoke(self, messages):
        import httpx
        formatted = []
        for msg in messages:
            if hasattr(msg, "type"):
                role = "system" if msg.type == "system" else "user" if msg.type == "human" else "assistant"
                formatted.append({"role": role, "content": str(msg.content)})
            elif isinstance(msg, dict):
                formatted.append({"role": msg.get("role", "user"), "content": str(msg.get("content", ""))})

        url = f"{self.base_url}/chat/completions"
        payload = {
            "model": self.model_name,
            "messages": formatted,
            "temperature": 0.1
        }
        logger.info(f"[LMStudioLLM] Calling LMStudio API at {url} for model '{self.model_name}'...")
        with httpx.Client(timeout=self.timeout) as client:
            res = client.post(url, json=payload)
            res.raise_for_status()
            data = res.json()
            reply = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return LLMResponse(reply)


def get_llm(provider: Optional[str] = None, model_name: Optional[str] = None, api_key: Optional[str] = None):
    """Return an LLM instance or None. Never silently switches providers."""
    provider = (provider or "").lower()

    if provider == "offline" or provider == "":
        logger.info("[LLM FACTORY] Provider=offline → returning None (rule engine will handle)")
        return None

    if provider == "groq":
        key = api_key or settings.GROQ_API_KEY
        if not key or key.startswith("gsk_your"):
            logger.warning("[LLM FACTORY] Groq selected but no valid API key provided")
            return None
        try:
            from langchain_groq import ChatGroq
            logger.info(f"[LLM FACTORY] Using Groq model={model_name or settings.GROQ_MODEL}")
            return ChatGroq(
                groq_api_key=key,
                model_name=model_name or settings.GROQ_MODEL,
                temperature=0.1,
                request_timeout=30.0,
            )
        except Exception as e:
            logger.error(f"[LLM FACTORY] Groq init failed: {e}", exc_info=True)
            return None

    if provider == "ollama":
        if not model_name:
            logger.warning("[LLM FACTORY] Ollama selected but no model_name provided")
            return None
        logger.info(f"[LLM FACTORY] Using direct Ollama client for model={model_name}")
        return OllamaLLM(base_url="http://host.docker.internal:11434", model_name=model_name)

    if provider == "lmstudio":
        if not model_name:
            logger.warning("[LLM FACTORY] LM Studio selected but no model_name provided")
            return None
        logger.info(f"[LLM FACTORY] Using direct LM Studio client for model={model_name}")
        return LMStudioLLM(base_url="http://host.docker.internal:1234/v1", model_name=model_name)

    logger.warning(f"[LLM FACTORY] Unknown provider '{provider}' → returning None")
    return None

    logger.warning(f"[LLM FACTORY] Unknown provider '{provider}' → returning None")
    return None


# ─────────────────────────────────────────────
# INTENT CLASSIFIER
# ─────────────────────────────────────────────

_GREETING_WORDS = {"hi", "hello", "hey", "hiya", "howdy", "greetings", "good morning",
                   "good afternoon", "good evening", "sup", "what's up", "whats up"}
_THANKS_WORDS    = {"thanks", "thank you", "thank", "thx", "ty", "cheers", "appreciated"}
_IDENTITY_WORDS  = {"who are you", "what are you", "tell me about yourself", "what can you do",
                    "help", "how does this work"}

def _classify_intent(user_text: str, has_document: bool) -> str:
    stripped = user_text.strip().lower().rstrip("!?.,:;")

    # Only classify as DOCUMENT_UPLOAD for auto-triggered file upload extraction
    if stripped.startswith("extract details from document"):
        return "DOCUMENT_UPLOAD"

    if stripped in _GREETING_WORDS or any(stripped.startswith(g) for g in _GREETING_WORDS):
        return "GREETING"

    if any(t in stripped for t in _THANKS_WORDS):
        return "THANKS"

    if any(phrase in stripped for phrase in _IDENTITY_WORDS):
        return "IDENTITY"

    if any(k in stripped for k in ["change", "update", "edit", "set", "correct", "fix", "modify",
                                    "replace", "rename"]):
        return "EDIT_COMPLAINT"

    if any(k in stripped for k in ["log", "create", "report", "submit", "defect", "broken", "capsule", "tablet",
                                    "vial", "contamina", "leak", "discolor", "spot", "potency",
                                    "expir", "manufactur", "lot", "quantity", "issue"]):
        return "LOG_COMPLAINT"

    if any(k in stripped for k in ["what is", "what's", "tell me", "summarize", "summary", "summerize",
                                    "explain", "show", "describe", "risk", "severity",
                                    "batch number", "customer", "product name"]):
        return "QUERY_COMPLAINT"

    return "GENERAL_CHAT"


# ─────────────────────────────────────────────
# RULE ENGINE EXTRACTOR
# ─────────────────────────────────────────────

def _rule_based_document_extractor(text: str) -> Dict[str, Any]:
    """Pattern matching fallback — strictly parse document text, never invent values."""
    patterns = {
        "customer_name":      r"(?:customer\s*name|customer|organization|reporter)\s*[:\-]\s*([^\n\r,]+)",
        "complaint_source":   r"(?:complaint\s*source|source|customer\s*type)\s*[:\-]\s*([^\n\r,]+)",
        "product_name":       r"(?:product\s*name|product|drug\s*name|drug)\s*[:\-]\s*([^\n\r,]+)",
        "product_strength":   r"(?:product\s*strength|strength|dosage|grade)\s*[:\-]\s*([^\n\r,]+)",
        "batch_number":       r"(?:batch\s*(?:/\s*lot)?\s*(?:number|#|no)?|lot\s*(?:number|#|no)?)\s*[:\-]\s*([^\n\r,\s]+)",
        "manufacturing_date": r"(?:manufacturing\s*date|mfg\.?\s*date|mfg)\s*[:\-]\s*([^\n\r,]+)",
        "expiration_date":    r"(?:expiry\s*date|exp(?:iry|iration)?\s*date|expiry)\s*[:\-]\s*([^\n\r,]+)",
        "quantity_affected":  r"(?:quantity\s*affected|quantity|qty(?:\s*affected)?)\s*[:\-]\s*([^\n\r,]+)",
        "event_date":         r"(?:complaint\s*date|event\s*date|date\s*of\s*complaint)\s*[:\-]\s*([^\n\r,]+)",
        "defect_category":    r"(?:complaint\s*type|defect\s*category|category|defect|type)\s*[:\-]\s*([^\n\r,]+)",
        "description":        r"(?:detailed\s*complaint\s*description|complaint\s*description|description|defect\s*details)\s*[:\-]\s*([^\n\r]+)",
        "recommended_action": r"(?:requested\s*action|recommended\s*action|action)\s*[:\-]\s*([^\n\r]+)",
    }

    extracted: Dict[str, Any] = {}
    for key, pattern in patterns.items():
        m = re.search(pattern, text, re.IGNORECASE)
        if m:
            val = m.group(1).strip()
            extracted[key] = val if val and val.lower() not in ("null", "none", "") else None
        else:
            extracted[key] = None

    # Fallback: look for bare batch codes like AMX240712
    if not extracted.get("batch_number"):
        b = re.search(r"\b([A-Z]{2,5}\d{4,10})\b", text)
        extracted["batch_number"] = b.group(1) if b else None

    extracted["severity"] = None
    extracted["priority"] = None
    extracted["confidence"] = 0.85
    return extracted


# ─────────────────────────────────────────────
# NODE 1 — Intent Detection
# ─────────────────────────────────────────────

def intent_detector_node(state: ComplaintGraphState) -> ComplaintGraphState:
    user_text     = state.get("user_input", "")
    document_text = state.get("document_text") or ""
    intent = _classify_intent(user_text, bool(document_text.strip()))
    state["intent"] = intent
    logger.info(f"[NODE 1 - INTENT] input='{user_text[:80]}' → intent={intent}")
    return state


# ─────────────────────────────────────────────
# NODE 2 — Document Extractor
# ─────────────────────────────────────────────

def document_extractor_node(state: ComplaintGraphState) -> ComplaintGraphState:
    document_text = state.get("document_text") or ""
    if not document_text.strip():
        return state  # Nothing to extract

    logger.info(f"[NODE 2 - DOC EXTRACT] text_len={len(document_text)}")
    logger.info(f"[NODE 2 - DOC EXTRACT] preview: {document_text[:300]}")

    llm = get_llm(state.get("provider"), state.get("model_name"), state.get("api_key"))
    extracted: Dict[str, Any] = {}

    if llm:
        sys_msg = SystemMessage(content="""You are a pharmaceutical QA document extractor.
Extract complaint information from the document into EXACTLY this JSON schema. Return ONLY valid JSON, no extra text.

{
  "complaint_source": "string or null",
  "customer_name": "string or null",
  "product_name": "string or null",
  "product_strength": "string or null",
  "batch_number": "string or null",
  "manufacturing_date": "string or null",
  "expiration_date": "string or null",
  "quantity_affected": "string or null",
  "event_date": "string or null",
  "defect_category": "string or null",
  "description": "string or null",
  "severity": "CRITICAL | MAJOR | MINOR | null",
  "priority": "P1_CRITICAL | P2_HIGH | P3_MEDIUM | P4_LOW | null",
  "recommended_action": "string or null",
  "confidence": 0.95
}

RULES:
- Extract ONLY values present in the document text.
- Return null for any field not found.
- Never invent or fabricate values.
- Return ONLY valid JSON, nothing else.""")

        logger.info("[NODE 2 - DOC EXTRACT] Calling LLM...")
        try:
            res = llm.invoke([sys_msg, HumanMessage(content=f"Document:\n{document_text}")])
            logger.info(f"[NODE 2 - LLM RAW RESPONSE]\n{res.content}")
            json_match = re.search(r"\{.*\}", res.content, re.DOTALL)
            if json_match:
                extracted = json.loads(json_match.group(0))
                logger.info(f"[NODE 2 - PARSED JSON]\n{json.dumps(extracted, indent=2)}")
            else:
                logger.warning("[NODE 2] LLM response contained no JSON block, falling back to rule engine")
        except Exception as e:
            logger.error(f"[NODE 2] LLM extraction failed: {e}", exc_info=True)

    # Fallback: rule-based if LLM unavailable or returned nothing useful
    if not extracted or not any(v for v in extracted.values() if v is not None and v != 0.95):
        logger.info("[NODE 2] Using rule-based extractor fallback")
        extracted = _rule_based_document_extractor(document_text)
        logger.info(f"[NODE 2 - RULE ENGINE JSON]\n{json.dumps(extracted, indent=2)}")

    state["extracted_fields"] = extracted
    return state


# ─────────────────────────────────────────────
# NODE 3 — Chat Complaint Extractor
# ─────────────────────────────────────────────

def complaint_extractor_node(state: ComplaintGraphState) -> ComplaintGraphState:
    """Only runs on LOG_COMPLAINT or EDIT_COMPLAINT intents, not on greetings or general chat."""
    intent = state.get("intent", "")

    if intent not in ("LOG_COMPLAINT", "EDIT_COMPLAINT"):
        return state  # Skip extraction for greetings / queries / general chat

    if state.get("extracted_fields"):
        return state  # Already have fields from document upload

    user_input = state.get("user_input", "")
    llm = get_llm(state.get("provider"), state.get("model_name"), state.get("api_key"))
    extracted: Dict[str, Any] = {}

    if llm:
        sys_msg = SystemMessage(content="""Extract complaint details from user message into JSON. Return ONLY JSON:
{
  "customer_name": null,
  "product_name": null,
  "product_strength": null,
  "batch_number": null,
  "defect_category": null,
  "description": null,
  "recommended_action": null
}
Return null for any field not explicitly stated. Do not invent values.""")
        try:
            res = llm.invoke([sys_msg, HumanMessage(content=user_input)])
            json_match = re.search(r"\{.*\}", res.content, re.DOTALL)
            if json_match:
                extracted = json.loads(json_match.group(0))
        except Exception as e:
            logger.error(f"[NODE 3] Chat extraction failed: {e}", exc_info=True)

    if extracted:
        state["extracted_fields"] = extracted
    return state


# ─────────────────────────────────────────────
# NODE 4 — Schema Validator
# ─────────────────────────────────────────────

def schema_validator_node(state: ComplaintGraphState) -> ComplaintGraphState:
    extracted = state.get("extracted_fields") or {}
    errors = []
    if extracted:
        if not extracted.get("product_name"):
            errors.append("Product name not found.")
        if not extracted.get("description"):
            errors.append("Defect description not found.")
    state["schema_errors"] = errors
    state["is_valid"] = len(errors) == 0
    return state


# ─────────────────────────────────────────────
# NODE 5 — Risk Assessment
# ─────────────────────────────────────────────

def risk_assessment_node(state: ComplaintGraphState) -> ComplaintGraphState:
    """Only compute risk when we actually have extracted complaint fields."""
    extracted = state.get("extracted_fields") or {}

    # No extraction happened — skip risk assessment
    if not extracted or not any(v for v in extracted.values() if v is not None and v != 0.95):
        state["risk_assessment"] = None
        state["confidence_score"] = 0.0
        return state

    desc     = (extracted.get("description")     or "").lower()
    category = (extracted.get("defect_category") or "").lower()

    if any(k in desc or k in category for k in
           ["contam", "glass", "steril", "anaphylax", "death", "hospital", "particulate"]):
        patient_risk = "CRITICAL"; severity = "CRITICAL"; priority = "P1_CRITICAL"
        score = 94.0
        reasoning = "Critical patient safety hazard under FDA 21 CFR Part 211."
        containment = "Quarantine batch immediately. File 24-hour FAR to FDA."
        capa = "1. Immediate batch quarantine.\n2. Root cause analysis.\n3. Environmental monitoring."
    elif any(k in desc or k in category for k in
             ["dissolution", "subpotent", "superpotent", "potency",
              "discolor", "color", "spot", "brown"]):
        patient_risk = "HIGH"; severity = "MAJOR"; priority = "P2_HIGH"
        score = 76.0
        reasoning = "Major quality defect affecting drug appearance, dissolution, or potency."
        containment = "Hold remaining batch. Perform analytical assay on retain samples."
        capa = "1. Test retain samples.\n2. Review stability records for affected lot."
    else:
        patient_risk = "LOW"; severity = "MINOR"; priority = "P3_MEDIUM"
        score = 35.0
        reasoning = "Minor packaging or cosmetic issue with minimal patient impact."
        containment = "Log complaint. Notify QA."
        capa = "1. Inspect packaging line alignment.\n2. Verify carton labeling."

    extracted["severity"] = extracted.get("severity") or severity
    extracted["priority"] = extracted.get("priority") or priority

    state["risk_assessment"] = {
        "patient_safety_risk": patient_risk,
        "fda_reportable": score >= 70,
        "overall_risk_score": score,
        "severity_reasoning": reasoning,
        "containment_plan": containment,
    }
    state["capa_recommendation"] = capa
    state["root_cause_analysis"] = (
        f"Initial hypothesis: Material variance in lot {extracted.get('batch_number', 'this batch')}."
    )
    state["confidence_score"] = float(extracted.get("confidence") or 0.95)
    return state


# ─────────────────────────────────────────────
# NODE 6 — Database Updater
# ─────────────────────────────────────────────

def database_updater_node(state: ComplaintGraphState) -> ComplaintGraphState:
    state["database_record_id"] = state.get("complaint_id") or "COMP-NEW"
    return state


# ─────────────────────────────────────────────
# NODE 7 — Assistant Response
# ─────────────────────────────────────────────

def assistant_response_node(state: ComplaintGraphState) -> ComplaintGraphState:
    intent     = state.get("intent", "GENERAL_CHAT")
    user_input = state.get("user_input", "")
    extracted  = state.get("extracted_fields") or {}
    risk       = state.get("risk_assessment") or {}
    provider   = (state.get("provider") or "offline").lower()
    model      = state.get("model_name") or "rule-engine-v1"
    api_key    = state.get("api_key")
    history    = state.get("conversation_history") or []

    provider_label = (
        "Ollama" if provider == "ollama" else
        "LM Studio" if provider == "lmstudio" else
        "Groq Cloud" if provider == "groq" else
        "Rule Engine"
    )
    model_tag = f"*(Engine: {model} via {provider_label})*"

    # ── 1. DIRECT MODEL CONNECTION (Ollama / Groq / LM Studio) ──────────────
    llm = get_llm(provider, model, api_key)

    if llm:
        document_text = state.get("document_text") or ""
        doc_context = ""
        if document_text and len(document_text.strip()) > 0:
            doc_context = (
                f"\n\nAttached Document Content:\n"
                f"=== DOCUMENT START ===\n"
                f"{document_text[:8000]}\n"
                f"=== DOCUMENT END ==="
            )
        elif extracted and any(v for v in extracted.values() if v is not None and v != 0.95):
            doc_context = (
                f"\n\nCurrent complaint context:\n"
                f"- Customer: {extracted.get('customer_name')}\n"
                f"- Product: {extracted.get('product_name')} {extracted.get('product_strength') or ''}\n"
                f"- Batch: {extracted.get('batch_number')}\n"
                f"- Defect: {extracted.get('defect_category')}\n"
                f"- Description: {extracted.get('description')}\n"
                f"- Mfg Date: {extracted.get('manufacturing_date')}\n"
                f"- Expiry: {extracted.get('expiration_date')}\n"
                f"- Qty: {extracted.get('quantity_affected')}\n"
                f"- Severity: {extracted.get('severity')}\n"
                f"- Recommended Action: {extracted.get('recommended_action')}\n"
            )

        sys_prompt = SystemMessage(content=(
            "You are Pharma Sentinel AI, an expert pharmaceutical QA assistant. "
            "Answer the user directly and naturally in friendly markdown format. "
            "If a document is attached or complaint context is available, use it to answer questions, summarize, or analyze."
            + doc_context
        ))

        # Build conversation history (system prompt MUST be first!)
        lc_messages = []
        for msg in history[-10:]:          # last 10 turns for context
            role = msg.get("role", "")
            content = msg.get("content", "")
            # Strip out model tag from assistant messages to keep clean context
            clean_content = content.split("\n\n*(Engine:")[0].strip() if content else ""
            if role == "user":
                lc_messages.append(HumanMessage(content=content))
            elif role == "assistant" and clean_content:
                lc_messages.append(AIMessage(content=clean_content))

        full_prompt = [sys_prompt] + lc_messages + [HumanMessage(content=user_input)]

        try:
            logger.info(f"[NODE 7] Invoking {model} via {provider_label} with {len(full_prompt)} messages...")
            response = llm.invoke(full_prompt)
            if response and response.content:
                state["assistant_message"] = f"{response.content.strip()}\n\n{model_tag}"
                return state
        except Exception as e:
            logger.error(f"[NODE 7] LLM inference failed: {e}", exc_info=True)
            state["assistant_message"] = (
                f"⚠️ **Model Error** ({model} via {provider_label}): `{str(e)}`\n\n"
                "Please check that Ollama/LMStudio is running on your host machine and the model is pulled."
            )
            return state

    # ── Rule-engine fallback for offline mode ──────────────────────────────
    # Handles QUERY_COMPLAINT and GENERAL_CHAT when no LLM is available.
    # If extracted fields exist (from uploaded document), answer naturally.
    has_doc_context = bool(extracted and any(
        v for v in extracted.values() if v is not None and str(v) not in ("", "0.95", "None")
    ))
    lower = user_input.lower()

    if has_doc_context:
        # Map common questions to extracted field values
        if any(w in lower for w in ["batch", "lot", "lot number", "lot no"]):
            answer = f"The batch/lot number is **`{extracted.get('batch_number') or 'Not found in document'}`**."
        elif any(w in lower for w in ["product", "drug", "medicine", "medication"]):
            product = extracted.get('product_name') or 'Not found'
            strength = extracted.get('product_strength') or ''
            answer = f"The product is **{product}** {strength}.".strip()
        elif any(w in lower for w in ["customer", "client", "reporter", "who report"]):
            answer = f"The customer / reporter is **{extracted.get('customer_name') or 'Not found'}**."
        elif any(w in lower for w in ["severity", "critical", "major", "minor", "risk", "fda"]):
            sev = extracted.get('severity') or 'Not assessed'
            score = risk.get('overall_risk_score', 'N/A')
            answer = f"The FDA severity is **{sev}** (Risk Score: {score}/100)."
        elif any(w in lower for w in ["expir", "expiry", "exp date"]):
            answer = f"The expiry date is **{extracted.get('expiration_date') or 'Not found'}**."
        elif any(w in lower for w in ["manufactur", "mfg", "manufacture date"]):
            answer = f"The manufacturing date is **{extracted.get('manufacturing_date') or 'Not found'}**."
        elif any(w in lower for w in ["quantity", "qty", "how many", "how much affected"]):
            answer = f"Quantity affected: **{extracted.get('quantity_affected') or 'Not specified'}**."
        elif any(w in lower for w in ["defect", "complaint type", "category", "issue", "problem", "what is wrong"]):
            answer = f"Defect category: **{extracted.get('defect_category') or 'Not found'}**."
        elif any(w in lower for w in ["description", "detail", "what happen", "explain", "describe"]):
            answer = f"**Complaint description:**\n\n{extracted.get('description') or 'No description extracted.'}"
        elif any(w in lower for w in ["action", "recommend", "what to do", "next step"]):
            answer = f"Recommended action: **{extracted.get('recommended_action') or 'Not specified'}**."
        elif any(w in lower for w in ["summar", "overview", "tell me about", "what was"]):
            answer = (
                f"**Complaint Summary:**\n\n"
                f"- **Customer:** {extracted.get('customer_name') or 'N/A'}\n"
                f"- **Product:** {extracted.get('product_name') or 'N/A'} {extracted.get('product_strength') or ''}\n"
                f"- **Batch:** `{extracted.get('batch_number') or 'N/A'}`\n"
                f"- **Mfg / Expiry:** {extracted.get('manufacturing_date') or 'N/A'} → {extracted.get('expiration_date') or 'N/A'}\n"
                f"- **Defect:** {extracted.get('defect_category') or 'N/A'}\n"
                f"- **Severity:** {extracted.get('severity') or 'N/A'}\n"
                f"- **Description:** {extracted.get('description') or 'N/A'}"
            )
        else:
            # Generic: show what we know and offer to help
            answer = (
                f"I have the complaint document loaded. I can tell you about the **product**, "
                f"**batch number**, **customer**, **defect description**, **severity**, "
                f"**dates**, or **recommended action**. What would you like to know?"
            )

        state["assistant_message"] = f"{answer}\n\n{model_tag}"

    else:
        # No document context at all
        state["assistant_message"] = (
            f"I'm ready to help! {model_tag}\n\n"
            "Upload a complaint document (PDF/DOCX/EML) or describe a product defect "
            "to start the intake process. You can also switch to an on-device model "
            "(Ollama) or Groq for free-form conversation."
        )

    return state
