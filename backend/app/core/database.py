from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings
from app.core.logging import logger

db_url = settings.DATABASE_URL or ""

def create_db_engine_and_session(url: str):
    if not url or url.startswith("sqlite"):
        sqlite_url = "sqlite:///./pharma_complaints.db"
        eng = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    else:
        try:
            eng = create_engine(url, pool_pre_ping=True, pool_size=10, max_overflow=20, echo=False)
            eng.connect()
        except Exception as e:
            logger.warning(f"PostgreSQL engine initialization failed ({str(e)}). Falling back to SQLite.")
            sqlite_url = "sqlite:///./pharma_complaints.db"
            eng = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    
    sess = sessionmaker(autocommit=False, autoflush=False, bind=eng)
    return eng, sess

engine, SessionLocal = create_db_engine_and_session(db_url)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    global engine, SessionLocal
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables verified/created successfully.")
    except Exception as e:
        logger.warning(f"Database init error ({str(e)}). Falling back to SQLite.")
        sqlite_url = "sqlite:///./pharma_complaints.db"
        engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        Base.metadata.create_all(bind=engine)
        logger.info("SQLite database initialized successfully.")
