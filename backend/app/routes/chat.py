from fastapi import APIRouter

from app.models import ChatRequest, ChatResponse
from app.rag import answer_question

router = APIRouter(prefix="/api", tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    result = answer_question(request.project, request.question, request.top_k)
    return ChatResponse(**result)
