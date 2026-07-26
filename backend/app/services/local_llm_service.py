import httpx
import subprocess
import shutil
from typing import List, Dict, Any
from app.core.config import settings
from app.core.logging import logger


class LocalLLMDetectorService:
    @staticmethod
    async def detect_available_models() -> List[Dict[str, Any]]:
        """Scans local system (Ollama HTTP & CLI, LM Studio) and cloud for available LLMs."""
        models = []
        found_ollama_names = set()

        # 1. Check Ollama HTTP API — host.docker.internal reaches the host from inside Docker
        for host in ["http://host.docker.internal:11434", "http://127.0.0.1:11434", settings.OLLAMA_BASE_URL]:
            try:
                async with httpx.AsyncClient(timeout=2.0) as client:
                    res = await client.get(f"{host}/api/tags")
                    if res.status_code == 200:
                        data = res.json()
                        for m in data.get("models", []):
                            name = m.get("name")
                            if name and name not in found_ollama_names:
                                found_ollama_names.add(name)
                                models.append({
                                    "id": f"ollama:{name}",
                                    "name": f"💻 On-Device: {name} (Ollama)",
                                    "provider": "ollama",
                                    "model_name": name,
                                    "is_local": True
                                })
                        break  # stop after first successful host
            except Exception:
                pass

        # 2. Check Ollama CLI fallback if ollama is installed on system PATH
        if shutil.which("ollama"):
            try:
                res = subprocess.run(["ollama", "list"], capture_output=True, text=True, timeout=3)
                if res.returncode == 0:
                    lines = res.stdout.strip().split("\n")
                    # Skip header line (NAME ID SIZE MODIFIED)
                    for line in lines[1:]:
                        parts = line.split()
                        if parts:
                            name = parts[0]
                            if name and name not in found_ollama_names:
                                found_ollama_names.add(name)
                                models.append({
                                    "id": f"ollama:{name}",
                                    "name": f"💻 On-Device: {name} (Ollama)",
                                    "provider": "ollama",
                                    "model_name": name,
                                    "is_local": True
                                })
            except Exception as e:
                logger.warning(f"Ollama CLI scan error: {str(e)}")

        # 3. Check LM Studio / LocalAI — host.docker.internal for Docker compatibility
        for host in ["http://host.docker.internal:1234/v1", "http://127.0.0.1:1234/v1", settings.LOCAL_LLM_URL]:
            try:
                async with httpx.AsyncClient(timeout=1.5) as client:
                    res = await client.get(f"{host}/models")
                    if res.status_code == 200:
                        data = res.json()
                        for m in data.get("data", []):
                            name = m.get("id")
                            models.append({
                                "id": f"lmstudio:{name}",
                                "name": f"💻 On-Device: {name} (LM Studio)",
                                "provider": "lmstudio",
                                "model_name": name,
                                "is_local": True
                            })
                        break
            except Exception:
                pass

        # 4. Add Groq Cloud option if API key exists
        if settings.GROQ_API_KEY and not settings.GROQ_API_KEY.startswith("gsk_your"):
            models.append({
                "id": f"groq:{settings.GROQ_MODEL}",
                "name": f"☁️ Cloud Groq: {settings.GROQ_MODEL}",
                "provider": "groq",
                "model_name": settings.GROQ_MODEL,
                "is_local": False
            })

        # 5. Always include standard Groq option for user custom API key
        models.append({
            "id": "groq:llama-3.3-70b-versatile",
            "name": "☁️ Cloud Groq: llama-3.3-70b-versatile (Custom Key)",
            "provider": "groq",
            "model_name": "llama-3.3-70b-versatile",
            "is_local": False
        })

        # 6. Fallback Rule Engine (always available)
        models.append({
            "id": "offline:rule-engine",
            "name": "⚡ On-Device Deterministic Rule Engine (No API / Offline)",
            "provider": "offline",
            "model_name": "rule-engine-v1",
            "is_local": True
        })

        logger.info(f"Detected {len(models)} available LLM providers/models.")
        return models
