from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.sql.expression import func
from typing import List
from datetime import datetime, timedelta
from passlib.context import CryptContext
import random
import models, schemas
import database
from database import engine, get_db

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
models.Base.metadata.create_all(bind=engine)
app = FastAPI(title="PixelPath API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_last_streak_date(user: models.User, db: Session):
    dates = []
    last_score = db.query(models.QuizScore).filter(
        models.QuizScore.user_id == user.id,
        models.QuizScore.is_practice == False
    ).order_by(models.QuizScore.completed_at.desc()).first()
    if last_score and last_score.completed_at:
        dates.append(last_score.completed_at.date())

    last_weekly = db.query(models.WeeklyCompletion).filter(
        models.WeeklyCompletion.user_id == user.id
    ).order_by(models.WeeklyCompletion.completed_at.desc()).first()
    if last_weekly and last_weekly.completed_at:
        dates.append(last_weekly.completed_at.date())

    if user.last_daily_completed:
        dates.append(user.last_daily_completed.date())

    return max(dates) if dates else None

def check_and_reset_streak(user: models.User, db: Session):
    today = datetime.now().date()
    yesterday = today - timedelta(days=1)
    last_date = get_last_streak_date(user, db)

    if last_date is None or last_date < yesterday:
        if user.streak != 0:
            user.streak = 0
            db.commit()
            db.refresh(user)
    elif (user.streak or 0) == 0:
        user.streak = 1
        db.commit()
        db.refresh(user)

@app.on_event("startup")
def startup_event():
    db = database.SessionLocal()
    try:
        if db.query(models.Question).count() == 0:
            import seed
            seed.seed_data()
    except Exception as e:
        print(f"Error auto-seeding: {e}")
    finally:
        db.close()

@app.post("/users/register")
def register_user(data: schemas.UserRegister, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter((models.User.username == data.username) | (models.User.email == data.email)).first()
    if existing: 
        raise HTTPException(status_code=400, detail="Username/Email taken")

    hashed = pwd_context.hash(data.password)
    
    avatars = ["fa-user-astronaut", "fa-user-ninja", "fa-user-secret", "fa-robot", "fa-ghost"]
    selected_avatar = random.choice(avatars)
    
    new_user = models.User(
        username=data.username, 
        email=data.email, 
        phone_number=data.phone_number, 
        hashed_password=hashed,
        avatar=selected_avatar,
        streak=0
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/users/login")
def login_user(data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == data.username).first()
    if not user or not pwd_context.verify(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
        
    check_and_reset_streak(user, db)
    return user

@app.get("/user/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user: 
        raise HTTPException(status_code=404, detail="Not found")
    
    check_and_reset_streak(user, db)
    return user

@app.get("/user/{user_id}/stats", response_model=schemas.UserStats)
def get_user_stats(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user: 
        raise HTTPException(status_code=404, detail="Not found")
    
    scores = db.query(models.QuizScore).filter(models.QuizScore.user_id == user_id).all()
    total = len(scores)
    avg_acc = sum(s.accuracy for s in scores) / total if total > 0 else 0.0
    
    avatar_class = getattr(user, 'avatar', None) or "fa-user-astronaut"
    
    return {
        "username": user.username, "xp": user.xp, "level": user.level, 
        "streak": user.streak, "total_quizzes": total, "avg_accuracy": round(avg_acc, 1),
        "avatar": avatar_class
    }

@app.get("/leaderboard", response_model=List[schemas.LeaderboardUser])
def get_leaderboard(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.xp.desc(), models.User.id.asc()).limit(10).all()
    return [{
        "username": u.username, 
        "xp": u.xp, 
        "level": u.level,
        "avatar": getattr(u, 'avatar', None) or "fa-user-astronaut"
    } for u in users]

@app.get("/leaderboard/rank/{user_id}")
def get_user_leaderboard_rank(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    ahead_count = db.query(models.User).filter(
        (models.User.xp > user.xp) | ((models.User.xp == user.xp) & (models.User.id < user.id))
    ).count()
    total_users = db.query(models.User).count()
    return {
        "rank": ahead_count + 1,
        "total_users": total_users,
        "username": user.username,
        "xp": user.xp,
        "level": user.level,
        "avatar": getattr(user, 'avatar', None) or "fa-user-astronaut"
    }

ALLOWED_AVATARS = {
    "fa-user-astronaut", "fa-user-ninja", "fa-user-secret", "fa-robot",
    "fa-ghost", "fa-dragon", "fa-hat-wizard", "fa-cat"
}

@app.post("/users/{user_id}/avatar")
def update_user_avatar(user_id: int, data: schemas.AvatarRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if data.avatar not in ALLOWED_AVATARS:
        raise HTTPException(status_code=400, detail="Invalid avatar selection")
    user.avatar = data.avatar
    db.commit()
    db.refresh(user)
    return {"status": "success", "avatar": user.avatar}

THEME_COSTS = {"emerald": 0, "amber": 200, "cyan": 500, "fuchsia": 1000}

@app.post("/users/{user_id}/theme")
def purchase_or_equip_theme(user_id: int, data: schemas.ThemeRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user: 
        raise HTTPException(status_code=404, detail="Not found")
    
    theme = data.theme_name
    if theme not in THEME_COSTS: 
        raise HTTPException(status_code=400, detail="Invalid theme")

    unlocked = user.unlocked_themes.split(",")
    if theme in unlocked:
        user.active_theme = theme
    else:
        cost = THEME_COSTS[theme]
        if user.xp < cost: 
            raise HTTPException(status_code=400, detail="Insufficient XP")
        unlocked.append(theme)
        user.unlocked_themes = ",".join(unlocked)
        user.active_theme = theme
    
    db.commit()
    db.refresh(user)
    return {"status": "success", "active_theme": user.active_theme, "unlocked_themes": user.unlocked_themes, "xp": user.xp}

@app.get("/levels/{level_id}/questions")
def get_level_questions(level_id: int, db: Session = Depends(get_db)):
    db_questions = db.query(models.Question).filter(models.Question.level == level_id).all()
    if db_questions:
        return [{"id": q.id, "prompt_before": q.prompt_before, "prompt_after": q.prompt_after, "answer": q.correct_answer} for q in db_questions]
    return []

@app.get("/daily/questions")
def get_daily_questions(db: Session = Depends(get_db)):
    daily_qs = db.query(models.Question).order_by(func.random()).limit(5).all()
    return [{"id": q.id, "prompt_before": q.prompt_before, "prompt_after": q.prompt_after, "answer": q.correct_answer} for q in daily_qs]

@app.get("/practice/questions/{user_id}")
def get_practice_questions(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user: 
        raise HTTPException(status_code=404)
    practice_qs = db.query(models.Question).filter(models.Question.level <= user.level).order_by(func.random()).limit(5).all()
    return [{"id": q.id, "prompt_before": q.prompt_before, "prompt_after": q.prompt_after, "answer": q.correct_answer} for q in practice_qs]

def get_current_week_key() -> str:
    iso = datetime.now().isocalendar()
    return f"{iso[0]}-W{iso[1]:02d}"

@app.get("/weekly/status/{user_id}")
def get_weekly_status(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    week_key = get_current_week_key()
    completed = db.query(models.WeeklyCompletion).filter(
        models.WeeklyCompletion.user_id == user_id,
        models.WeeklyCompletion.week_key == week_key
    ).first() is not None
    return {"unlocked": user.level >= 5, "completed_this_week": completed, "week_key": week_key}

@app.get("/weekly/questions/{user_id}")
def get_weekly_questions(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.level < 5:
        raise HTTPException(status_code=403, detail="Weekly Challenge unlocks at Module 5")
    week_key = get_current_week_key()
    already_done = db.query(models.WeeklyCompletion).filter(
        models.WeeklyCompletion.user_id == user_id,
        models.WeeklyCompletion.week_key == week_key
    ).first()
    if already_done:
        raise HTTPException(status_code=400, detail="Weekly Challenge already completed this week")
    weekly_qs = db.query(models.Question).filter(models.Question.level <= user.level).order_by(func.random()).limit(12).all()
    return [{"id": q.id, "prompt_before": q.prompt_before, "prompt_after": q.prompt_after, "answer": q.correct_answer} for q in weekly_qs]

@app.post("/levels/submit-quiz")
def submit_quiz(data: schemas.QuizSubmit, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == data.user_id).first()
    if not user: 
        raise HTTPException(status_code=404, detail="User not found")

    now = datetime.now()
    today = now.date()
    yesterday = today - timedelta(days=1)

    if data.is_weekly:
        if user.level < 5:
            raise HTTPException(status_code=403, detail="Weekly Challenge unlocks at Module 5")
        week_key = get_current_week_key()
        existing_weekly = db.query(models.WeeklyCompletion).filter(
            models.WeeklyCompletion.user_id == user.id,
            models.WeeklyCompletion.week_key == week_key
        ).first()
        if existing_weekly:
            raise HTTPException(status_code=400, detail="Weekly Challenge already completed this week")

    # Calculate daily streak across module quizzes, daily missions, and weekly challenges
    if not data.is_practice:
        last_date = get_last_streak_date(user, db)
        if last_date == yesterday:
            user.streak = (user.streak or 0) + 1
        elif last_date == today:
            if (user.streak or 0) == 0:
                user.streak = 1
        else:
            user.streak = 1

    accuracy = round((data.score / data.total_questions) * 100, 1) if data.total_questions > 0 else 0.0
    streak_mult = 1.0 + (user.streak * 0.05)
    xp_per_q = 30 if data.is_weekly else (20 if data.is_daily else 10)
    base_xp = data.score * xp_per_q
    xp_gained = int(base_xp * streak_mult)

    user.xp += xp_gained
    leveled_up = False
    if data.is_weekly:
        weekly_record = models.WeeklyCompletion(
            user_id=user.id,
            week_key=get_current_week_key(),
            score=data.score,
            total_questions=data.total_questions,
            accuracy=accuracy,
            xp_gained=xp_gained,
            completed_at=now
        )
        db.add(weekly_record)
    elif data.is_daily:
        user.last_daily_completed = now
    elif not data.is_practice and user.level <= data.level and accuracy >= 70.0:
        user.level = data.level + 1
        leveled_up = True

    if not data.is_weekly:
        score_record = models.QuizScore(
            user_id=user.id, 
            level=data.level, 
            score=data.score, 
            total_questions=data.total_questions, 
            accuracy=accuracy, 
            xp_gained=xp_gained, 
            completed_at=now,
            is_daily=data.is_daily,
            is_practice=data.is_practice
        )
        db.add(score_record)

    # Record question-level telemetry for SWOT analysis (module runs)
    if data.question_logs and not data.is_weekly and not data.is_daily and not data.is_practice:
        for q_log in data.question_logs:
            record = models.UserQuestionLog(
                user_id=user.id,
                question_id=q_log.id,
                level=data.level,
                prompt_before=q_log.prompt_before,
                prompt_after=q_log.prompt_after,
                correct_answer=q_log.correct_answer,
                status=q_log.status
            )
            db.add(record)

    db.commit()
    db.refresh(user)

    return {
        "score": data.score, 
        "accuracy": accuracy, 
        "xp_gained": xp_gained, 
        "new_total_xp": user.xp, 
        "new_level": user.level,
        "new_streak": user.streak,
        "leveled_up": leveled_up
    }

@app.get("/user/{user_id}/swot")
def get_user_swot(user_id: int, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    completed_scores = db.query(models.QuizScore).filter(
        models.QuizScore.user_id == user_id,
        (models.QuizScore.is_daily == False) | (models.QuizScore.is_daily == None),
        models.QuizScore.is_practice == False
    ).all()
    
    completed_level_ids = {s.level for s in completed_scores}
    
    for lvl in range(1, user.level):
        completed_level_ids.add(lvl)

    logs = db.query(models.UserQuestionLog).filter(models.UserQuestionLog.user_id == user_id).all()
    for l in logs:
        completed_level_ids.add(l.level)

    sorted_levels = sorted(list(completed_level_ids))

    analysis_by_level = {}
    for lvl in sorted_levels:
        lvl_logs = [l for l in logs if l.level == lvl]

        strengths = []
        weaknesses = []
        opportunities = []
        
        seen_prompts = set()
        for item in reversed(lvl_logs):
            key = f"{item.prompt_before}|{item.prompt_after}"
            if key in seen_prompts:
                continue
            seen_prompts.add(key)
            
            payload = {
                "prompt_before": item.prompt_before,
                "prompt_after": item.prompt_after,
                "answer": item.correct_answer
            }
            if item.status == "first_try":
                strengths.append(payload)
            elif item.status == "retry_pass":
                opportunities.append(payload)
            elif item.status == "failed_both":
                weaknesses.append(payload)

        if not lvl_logs:
            fallback_questions = db.query(models.Question).filter(models.Question.level == lvl).all()
            for fq in fallback_questions:
                strengths.append({
                    "prompt_before": fq.prompt_before,
                    "prompt_after": fq.prompt_after,
                    "answer": fq.correct_answer
                })

        threat_warnings = []
        if len(weaknesses) >= 4:
            threat_level = "CRITICAL"
            threat_warnings.append("Severe knowledge gap: High number of unresolved question failures.")
            threat_warnings.append("Recommended: Revisit module guidebook and retake practice before advancing.")
        elif len(weaknesses) >= 2:
            threat_level = "MODERATE"
            threat_warnings.append("Repeated syntax errors detected on multiple concepts.")
        elif len(opportunities) >= 3:
            threat_level = "LOW"
            threat_warnings.append("Hesitation risk: Several questions required a second attempt.")
        else:
            threat_level = "NONE"

        analysis_by_level[lvl] = {
            "strengths": strengths,
            "weaknesses": weaknesses,
            "opportunities": opportunities,
            "threat_level": threat_level,
            "threats": threat_warnings,
            "total_logged": len(strengths) + len(weaknesses) + len(opportunities)
        }

    return {"completed_levels": sorted_levels, "analysis": analysis_by_level}