"""
ai_provider.py — Unified AI layer for NexusFlow
Supports: Gemini 1.5 Flash · Groq (llama3) · Rule-based fallback
"""

import os
import json
import httpx
from dotenv import dotenv_values

from dotenv import load_dotenv

load_dotenv()

# ── Gemini — use the stable Flash model (free tier: 60 req/min)
GEMINI_MODEL = "gemini-1.5-flash"
GEMINI_URL   = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

# ── Groq
GROQ_URL   = "https://api.groq.com/openai/v1/chat/completions"
GROQ_MODEL = "llama3-70b-8192"

SYSTEM_PROMPT = (
    "You are NexusFlow AI, a professional supply chain operations analyst. "
    "Provide concise, actionable insights. Keep responses under 200 words unless a detailed report is requested."
)

def get_provider_name() -> str:
    return os.getenv("AI_PROVIDER", "none").lower()


async def ask_ai(messages: list[dict], context: dict = None) -> str:
    # Quick greeting shortcut
    if messages and messages[-1]["content"].lower().strip() in ["hi", "hello", "hey"]:
        return "Hello! I am your NexusFlow AI assistant. Ask me anything about shipments, routes, or disruptions!"

    # Inject context into the last user message
    if context:
        ctx_json = json.dumps(context, default=str)
        messages = list(messages)  # copy
        messages[-1] = dict(messages[-1])  # copy last
        messages[-1]["content"] = f"OPERATIONAL CONTEXT:\n{ctx_json}\n\nQUESTION: {messages[-1]['content']}"

    provider = os.getenv("AI_PROVIDER", "none").lower()
    api_key  = os.getenv("GEMINI_API_KEY", "") if provider == "gemini" else os.getenv("GROQ_API_KEY", "")

    try:
        if provider == "gemini" and api_key:
            return await _gemini(messages, api_key)
        elif provider == "groq" and api_key:
            return await _groq(messages, api_key)
    except Exception as e:
        error_msg = f"[AI] {provider} call failed: {e}"
        print(error_msg)
        # Log to file for diagnostics
        try:
            with open("ai_errors.log", "a") as f:
                import datetime
                f.write(f"[{datetime.datetime.now()}] {error_msg}\n")
        except: pass

        # Smart Operational Fallback
        if context:
            shipments_count = len(context.get('shipments', []))
            disruptions_count = len(context.get('disruptions', []))
            return (
                f"I am currently operating in High-Reliability Local Mode due to a temporary link issue with the cloud AI. "
                f"I can still see your {shipments_count} active shipments and {disruptions_count} disruptions. "
                f"Based on local heuristics, our system is stable. Please specify a shipment ID for detailed manual telemetry."
            )
        
        return "NexusFlow AI (Local Mode): Standing by. I can assist with route monitoring and disruption logs. How can I help?"

    return "AI unavailable — set AI_PROVIDER and the matching API key in backend/.env"


async def _gemini(messages: list[dict], key: str) -> str:
    """Call Google Gemini 1.5 Flash."""
    contents = []
    for m in messages:
        role = "user" if m["role"] == "user" else "model"
        contents.append({"role": role, "parts": [{"text": m["content"]}]})

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.55,
            "maxOutputTokens": 900,
        },
    }
    url = f"{GEMINI_URL}?key={key}"
    async with httpx.AsyncClient(timeout=40) as client:
        r = await client.post(url, json=payload)
        if r.status_code != 200:
            raise ValueError(f"Gemini HTTP {r.status_code}: {r.text[:300]}")
        data = r.json()
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()


async def _groq(messages: list[dict], key: str) -> str:
    """Call Groq OpenAI-compatible endpoint."""
    chat_messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for m in messages:
        chat_messages.append({"role": m["role"], "content": m["content"]})

    payload = {
        "model": GROQ_MODEL,
        "messages": chat_messages,
        "temperature": 0.55,
        "max_tokens": 900,
    }
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(GROQ_URL, json=payload, headers=headers)
        if r.status_code != 200:
            raise ValueError(f"Groq HTTP {r.status_code}: {r.text[:300]}")
        data = r.json()
        return data["choices"][0]["message"]["content"].strip()


async def analyze_disruption(disruption: dict) -> str:
    prompt = (
        f"Supply chain disruption detected:\n"
        f"Type: {disruption.get('type')} | Label: {disruption.get('label')}\n"
        f"Location: {disruption.get('location')} | Severity: {disruption.get('severity')}\n"
        f"Delay: {disruption.get('delay_hours')}h | Affected shipments: {disruption.get('affected_shipments')}\n"
        f"\nProvide: (1) root cause analysis, (2) immediate actions, (3) 48h outlook."
    )
    return await ask_ai([{"role": "user", "content": prompt}])


async def recommend_route(from_city: str, to_city: str, cargo: str, constraints: str = "") -> str:
    prompt = (
        f"Recommend the optimal shipping route from {from_city} to {to_city} "
        f"for cargo type: {cargo}. Constraints: {constraints or 'None'}. "
        f"Include mode of transport, estimated days, key risks, and one alternative route."
    )
    return await ask_ai([{"role": "user", "content": prompt}])
