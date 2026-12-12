from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .schemas import ChatRequest, ChatResponse
from .providers import generate, ProviderError

app = FastAPI(title=settings.app_name, version="0.1.0")

origins = [x.strip() for x in settings.cors_origins.split(",") if x.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.app_name, "provider": settings.ai_provider}

@app.post("/api/chat", response_model=ChatResponse)
async def chat(body: ChatRequest):
    try:
        reply, provider, model = await generate([m.model_dump() for m in body.messages])
        return ChatResponse(reply=reply, provider=provider, model=model)
    except ProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=500, detail="Lỗi máy chủ khi xử lý yêu cầu AI.")
