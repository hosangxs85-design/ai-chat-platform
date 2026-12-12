import httpx
from .config import settings

class ProviderError(RuntimeError):
    pass

async def generate(messages: list[dict]) -> tuple[str, str, str]:
    provider = settings.ai_provider.lower()

    if provider == "mock":
        last = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")
        return (
            "Backend đã nhận được tin nhắn của bạn. Đây là phản hồi kiểm tra (mock), chưa phải câu trả lời từ mô hình AI. "
            f"Tin nhắn gần nhất: {last[:500]}",
            "mock", "development"
        )

    if provider == "gemini":
        if not settings.gemini_api_key:
            raise ProviderError("Thiếu GEMINI_API_KEY trong backend/.env")
        contents = []
        system_text = []
        for m in messages:
            if m["role"] == "system":
                system_text.append(m["content"])
            else:
                contents.append({
                    "role": "model" if m["role"] == "assistant" else "user",
                    "parts": [{"text": m["content"]}]
                })
        payload = {"contents": contents}
        if system_text:
            payload["systemInstruction"] = {"parts": [{"text": "\n".join(system_text)}]}
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(
                url, params={"key": settings.gemini_api_key}, json=payload
            )
        if response.is_error:
            raise ProviderError(f"Gemini API {response.status_code}: {response.text[:1000]}")
        data = response.json()
        try:
            text = "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
        except (KeyError, IndexError, TypeError):
            raise ProviderError("Gemini trả về dữ liệu không có nội dung văn bản.")
        return text, "gemini", settings.gemini_model

    if provider in ("ollama", "openai_compatible"):
        if provider == "ollama":
            base = settings.ollama_base_url.rstrip("/") + "/v1"
            key = "ollama"
            model = settings.ollama_model
        else:
            base = settings.openai_base_url.rstrip("/")
            key = settings.openai_api_key
            model = settings.openai_model
            if not key:
                raise ProviderError("Thiếu OPENAI_API_KEY trong backend/.env")
        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post(
                base + "/chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json={"model": model, "messages": messages, "stream": False},
            )
        if response.is_error:
            raise ProviderError(f"{provider} API {response.status_code}: {response.text[:1000]}")
        data = response.json()
        try:
            text = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            raise ProviderError(f"{provider} trả về định dạng không hợp lệ.")
        return text, provider, model

    raise ProviderError(f"AI_PROVIDER không được hỗ trợ: {provider}")
