import pymysql
import urllib.parse
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

USER = "root"
PASSWORD = "Laddu@1644"
ENCODED_PASSWORD = urllib.parse.quote_plus(PASSWORD)
HOST = "localhost"
DB_NAME = "pixelpath"

# Automatically create database 'pixelpath' if it doesn't exist
connection = pymysql.connect(host=HOST, user=USER, password=PASSWORD)
with connection.cursor() as cursor:
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME};")
connection.close()

# Connection URL using the URL-encoded password
SQLALCHEMY_DATABASE_URL = f"mysql+pymysql://{USER}:{ENCODED_PASSWORD}@{HOST}/{DB_NAME}"

engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()