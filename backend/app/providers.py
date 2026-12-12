import httpx
from .config import settings


class ProviderError(RuntimeError):
    """An expected error returned by an AI provider."""


def _extract_openai_text(data: dict, provider: str) -> str:
    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        raise ProviderError(f"{provider} trả về dữ liệu không đúng định dạng.")
    if isinstance(content, list):
        content = "".join(part.get("text", "") for part in content if isinstance(part, dict))
    if not isinstance(content, str) or not content.strip():
        raise ProviderError(f"{provider} không trả về nội dung văn bản.")
    return content.strip()


async def _generate_gemini(messages: list[dict]) -> tuple[str, str, str]:
    if not settings.gemini_api_key:
        raise ProviderError("Thiếu GEMINI_API_KEY trong backend/.env.")

    system_parts = [item["content"] for item in messages if item["role"] == "system"]
    contents = []
    for item in messages:
        if item["role"] == "system":
            continue
        role = "model" if item["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": item["content"]}]})
    if not contents:
        raise ProviderError("Cần ít nhất một tin nhắn người dùng để gọi Gemini.")

    payload = {
        "contents": contents,
        "generationConfig": {"maxOutputTokens": settings.max_output_tokens},
    }
    if system_parts:
        payload["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.post(url, params={"key": settings.gemini_api_key}, json=payload)
    except httpx.TimeoutException as exc:
        raise ProviderError("Gemini quá thời gian phản hồi.") from exc
    except httpx.HTTPError as exc:
        raise ProviderError("Không thể kết nối Gemini.") from exc

    if response.is_error:
        detail = response.text[:600]
        raise ProviderError(f"Gemini API {response.status_code}: {detail}")
    try:
        data = response.json()
        parts = data["candidates"][0]["content"]["parts"]
        answer = "".join(part.get("text", "") for part in parts if isinstance(part, dict)).strip()
    except (ValueError, KeyError, IndexError, TypeError):
        raise ProviderError("Gemini trả về dữ liệu không có nội dung văn bản.")
    if not answer:
        raise ProviderError("Gemini trả về câu trả lời trống.")
    return answer, "gemini", settings.gemini_model


async def _generate_openai_compatible(messages: list[dict], provider: str) -> tuple[str, str, str]:
    if provider == "ollama":
        base_url = f"{settings.ollama_base_url}/v1"
        api_key = "ollama"
        model = settings.ollama_model
    else:
        base_url = settings.openai_base_url
        api_key = settings.openai_api_key
        model = settings.openai_model
        if not api_key:
            raise ProviderError("Thiếu OPENAI_API_KEY trong backend/.env.")

    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "max_tokens": settings.max_output_tokens,
    }
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json=payload,
            )
    except httpx.TimeoutException as exc:
        raise ProviderError(f"{provider} quá thời gian phản hồi.") from exc
    except httpx.HTTPError as exc:
        raise ProviderError(f"Không thể kết nối {provider}.") from exc

    if response.is_error:
        raise ProviderError(f"{provider} API {response.status_code}: {response.text[:600]}")
    try:
        answer = _extract_openai_text(response.json(), provider)
    except ValueError as exc:
        raise ProviderError(f"{provider} trả về JSON không hợp lệ.") from exc
    return answer, provider, model


async def generate(messages: list[dict]) -> tuple[str, str, str]:
    provider = settings.ai_provider
    if provider == "mock":
        latest = next((item["content"] for item in reversed(messages) if item["role"] == "user"), "")
        return (
            "NEXUS đã nhận được tin nhắn. Đây là phản hồi kiểm tra của chế độ MOCK, "
            "chưa phải câu trả lời từ mô hình AI thật.\n\n"
            f"Tin nhắn gần nhất: {latest[:500]}",
            "mock",
            "development",
        )
    if provider == "gemini":
        return await _generate_gemini(messages)
    if provider in {"ollama", "openai_compatible"}:
        return await _generate_openai_compatible(messages, provider)
    raise ProviderError(f"AI_PROVIDER không được hỗ trợ: {provider}.")
