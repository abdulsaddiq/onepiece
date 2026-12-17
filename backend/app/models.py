from datetime import datetime, timezone
from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .core.database import Base


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str | None] = mapped_column(String, unique=True, index=True, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    username: Mapped[str] = mapped_column(String, unique=True, index=True, default="Straw Voyager")
    title: Mapped[str] = mapped_column(String, default="Rookie Navigator")
    avatar: Mapped[str] = mapped_column(String, default="navigator")
    bounty: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))


class Inventory(Base):
    __tablename__ = "inventory"
    __table_args__ = (UniqueConstraint("user_id", "power_id", name="uq_inventory_user_power"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    power_id: Mapped[str] = mapped_column(String, index=True)
    status: Mapped[str] = mapped_column(String, default="locked")
    equipped: Mapped[bool] = mapped_column(Boolean, default=False)


class ChatConversation(Base):
    __tablename__ = "chat_conversations"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    title: Mapped[str] = mapped_column(String, default="New conversation")
    category: Mapped[str | None] = mapped_column(String, nullable=True, default=None)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("chat_conversations.id"))
    role: Mapped[str] = mapped_column(String)
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    attachments: Mapped[list["Attachment"]] = relationship(
        "Attachment",
        back_populates="message",
        cascade="all, delete-orphan",
    )


class Attachment(Base):
    __tablename__ = "attachments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    conversation_id: Mapped[int] = mapped_column(ForeignKey("chat_conversations.id", ondelete="CASCADE"))
    message_id: Mapped[int | None] = mapped_column(
        ForeignKey("chat_messages.id", ondelete="CASCADE"),
        nullable=True,
        default=None,
    )
    original_filename: Mapped[str] = mapped_column(String)
    stored_filename: Mapped[str] = mapped_column(String, unique=True)
    mime_type: Mapped[str] = mapped_column(String)
    file_extension: Mapped[str] = mapped_column(String)
    file_size: Mapped[int] = mapped_column(Integer)
    media_type: Mapped[str] = mapped_column(String)
    storage_path: Mapped[str] = mapped_column(String)
    extracted_text: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    message: Mapped[ChatMessage | None] = relationship("ChatMessage", back_populates="attachments")


class ExaminationAttempt(Base):
    __tablename__ = "examination_attempts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    power_id: Mapped[str] = mapped_column(String)
    score: Mapped[float] = mapped_column(Float)
    passed: Mapped[bool] = mapped_column(Boolean)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))


class AdventureEvent(Base):
    __tablename__ = "adventure_events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    event_type: Mapped[str] = mapped_column(String)
    title: Mapped[str] = mapped_column(String)
    detail: Mapped[str] = mapped_column(String)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))


class BattleHistory(Base):
    __tablename__ = "battle_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True)
    fighter_1: Mapped[str] = mapped_column(String)
    fighter_2: Mapped[str] = mapped_column(String)
    fighter_1_loadout: Mapped[str] = mapped_column(Text, default="[]")
    fighter_2_loadout: Mapped[str] = mapped_column(Text, default="[]")
    conditions: Mapped[str] = mapped_column(String, default="Standard Grand Line Duel")
    result_text: Mapped[str] = mapped_column(Text)
    winner: Mapped[str] = mapped_column(String, default="Undecided")
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))


class BattleDuel(Base):
    __tablename__ = "battle_duels"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    player_fighter: Mapped[str] = mapped_column(String)
    opponent_fighter: Mapped[str] = mapped_column(String)
    difficulty: Mapped[str] = mapped_column(String, default="grand_line")
    equipped_powers_json: Mapped[str] = mapped_column(Text, default="[]")
    status: Mapped[str] = mapped_column(String, default="active")
    turn_number: Mapped[int] = mapped_column(Integer, default=1)
    player_hp: Mapped[int] = mapped_column(Integer, default=130)
    player_max_hp: Mapped[int] = mapped_column(Integer, default=130)
    opponent_hp: Mapped[int] = mapped_column(Integer, default=110)
    opponent_max_hp: Mapped[int] = mapped_column(Integer, default=110)
    player_stamina: Mapped[int] = mapped_column(Integer, default=100)
    bounty_awarded: Mapped[int] = mapped_column(Integer, default=0)
    combat_log_json: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
