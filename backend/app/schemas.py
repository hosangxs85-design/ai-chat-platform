from typing import Literal
from pydantic import BaseModel, Field

class Message(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str = Field(min_length=1, max_length=30000)

class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=80)

class ChatResponse(BaseModel):
    reply: str
    provider: str
    model: str
