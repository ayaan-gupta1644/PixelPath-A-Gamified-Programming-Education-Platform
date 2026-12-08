from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class UserRegister(BaseModel):
    username: str
    email: str
    phone_number: Optional[str] = None
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class QuestionAttemptLog(BaseModel):
    id: Optional[int] = None
    prompt_before: str
    prompt_after: str
    correct_answer: str
    status: str  # "first_try", "retry_pass", "failed_both"

class QuizSubmit(BaseModel):
    user_id: int
    level: int
    score: int
    total_questions: int
    is_daily: bool = False
    is_practice: bool = False
    is_weekly: bool = False
    final_streak: int = 0
    question_logs: Optional[List[QuestionAttemptLog]] = []

class ThemeRequest(BaseModel):
    theme_name: str

class AvatarRequest(BaseModel):
    avatar: str

class LeaderboardUser(BaseModel):
    username: str
    xp: int
    level: int
    avatar: str

class UserStats(BaseModel):
    username: str
    xp: int
    level: int
    streak: int
    total_quizzes: int
    avg_accuracy: float
    avatar: str

class QuizScoreResponse(BaseModel):
    id: int
    level: int
    score: int
    total_questions: int
    accuracy: float
    xp_gained: int
    completed_at: datetime
    is_daily: bool

    class Config:
        from_attributes = True

class QuestionResponse(BaseModel):
    id: int
    level: int
    prompt_before: str
    prompt_after: str

    class Config:
        from_attributes = True