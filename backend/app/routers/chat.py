import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Conversation, Message, User
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import answer_question
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/chat", tags=["chat"])


def generate_title(question: str) -> str:
    title = question.strip().split("\n")[0]
    return title[:60] + ("..." if len(title) > 60 else "")


@router.post("", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    if payload.conversation_id:
        conversation = (
            db.query(Conversation)
            .filter(Conversation.id == payload.conversation_id, Conversation.user_id == current_user.id)
            .first()
        )
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(
            user_id=current_user.id,
            title=generate_title(payload.question),
            document_ids=json.dumps(payload.document_ids or []),
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    user_msg = Message(conversation_id=conversation.id, role="user", content=payload.question)
    db.add(user_msg)
    db.commit()

    result = answer_question(payload.question, payload.document_ids)

    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=result["answer"],
        sources_json=json.dumps(result["sources"]),
    )
    db.add(assistant_msg)
    db.commit()

    return ChatResponse(
        answer=result["answer"],
        sources=result["sources"],
        conversation_id=conversation.id,
    )