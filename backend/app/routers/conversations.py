import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Conversation, Message, User
from app.schemas.conversation import ConversationOut, ConversationDetailOut, MessageOut
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/conversations", tags=["conversations"])


def _parse_document_ids(raw: str) -> list[str]:
    try:
        return json.loads(raw) if raw else []
    except json.JSONDecodeError:
        return []


@router.get("", response_model=list[ConversationOut])
def list_conversations(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    conversations = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )
    return [
        ConversationOut(
            id=c.id,
            title=c.title,
            document_ids=_parse_document_ids(c.document_ids),
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in conversations
    ]


@router.get("/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    convo = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not convo:
        raise HTTPException(status_code=404, detail="Conversation not found")

    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .all()
    )

    message_outs = []
    for m in messages:
        try:
            sources = json.loads(m.sources_json) if m.sources_json else []
        except json.JSONDecodeError:
            sources = []
        message_outs.append(
            MessageOut(id=m.id, role=m.role, content=m.content, sources=sources, created_at=m.created_at)
        )

    return ConversationDetailOut(
        id=convo.id,
        title=convo.title,
        document_ids=_parse_document_ids(convo.document_ids),
        created_at=convo.created_at,
        updated_at=convo.updated_at,
        messages=message_outs,
    )


@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    convo = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not convo:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(convo)
    db.commit()
    return {"status": "deleted", "conversation_id": conversation_id}