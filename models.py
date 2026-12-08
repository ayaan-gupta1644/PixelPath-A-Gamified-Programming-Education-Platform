from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True)
    email = Column(String(100), unique=True, index=True)
    phone_number = Column(String(20), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    xp = Column(Integer, default=0)
    level = Column(Integer, default=1)
    streak = Column(Integer, default=0)  # Corrected: New accounts start at 0 streak
    language = Column(String(50), default="Python")
    
    active_theme = Column(String(50), default="emerald")
    unlocked_themes = Column(String(255), default="emerald") 
    last_daily_completed = Column(DateTime, nullable=True)
    
    avatar = Column(String(50), default="fa-user-astronaut")

    quiz_scores = relationship("QuizScore", back_populates="user")

class QuizScore(Base):
    __tablename__ = "quiz_scores"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    level = Column(Integer, nullable=False)
    score = Column(Integer, nullable=False)
    total_questions = Column(Integer, nullable=False)
    accuracy = Column(Float, nullable=False)
    xp_gained = Column(Integer, nullable=False)
    completed_at = Column(DateTime, default=datetime.now)
    
    is_daily = Column(Boolean, default=False)
    is_practice = Column(Boolean, default=False)

    user = relationship("User", back_populates="quiz_scores")

class Quest(Base):
    __tablename__ = "quests"
    id = Column(Integer, primary_key=True, index=True)
    description = Column(String(255))
    xp_reward = Column(Integer)
    is_completed = Column(Boolean, default=False)

class Question(Base):
    __tablename__ = "questions"
    id = Column(Integer, primary_key=True, index=True)
    level = Column(Integer, index=True)
    prompt_before = Column(String(255))
    prompt_after = Column(String(255))
    correct_answer = Column(String(255))

class UserQuestionLog(Base):
    __tablename__ = "user_question_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=True)
    level = Column(Integer, nullable=False, index=True)
    prompt_before = Column(String(255))
    prompt_after = Column(String(255))
    correct_answer = Column(String(255))
    status = Column(String(50), nullable=False)  # "first_try", "retry_pass", "failed_both"
    recorded_at = Column(DateTime, default=datetime.now)

class WeeklyCompletion(Base):
    __tablename__ = "weekly_completions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    week_key = Column(String(20), nullable=False, index=True)  # e.g. "2026-W49"
    score = Column(Integer, nullable=False)
    total_questions = Column(Integer, nullable=False)
    accuracy = Column(Float, nullable=False)
    xp_gained = Column(Integer, nullable=False)
    completed_at = Column(DateTime, default=datetime.now)