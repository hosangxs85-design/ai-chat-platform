import logging
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .providers import ProviderError, generate
from .schemas import ChatRequest, ChatResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("nexus.api")

app = FastAPI(title=settings.app_name, version="1.0.0")
origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.app_name, "provider": settings.ai_provider}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    try:
        messages = [message.model_dump() for message in body.messages]
        reply, provider, model = await generate(messages)
        return ChatResponse(reply=reply, provider=provider, model=model)
    except ProviderError as exc:
        logger.warning("Provider request failed: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Unexpected error while processing chat request")
        raise HTTPException(status_code=500, detail="Lỗi máy chủ khi xử lý yêu cầu AI.") from exc
