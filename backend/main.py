import os
import logging
import uuid
from pathlib import Path
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from services.transcription import transcription_service
from services.summarization import summarization_service

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI palikation
app = FastAPI(
    title="Voice3D Summary API",
    description="Audio transcription and AI summarization API",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify actual origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Upload directory
UPLOAD_DIR = Path(os.getenv('UPLOAD_DIR', './uploads'))
UPLOAD_DIR.mkdir(exist_ok=True)

MAX_FILE_SIZE = int(os.getenv('MAX_FILE_SIZE_MB', '50')) * 1024 * 1024  # Convert to bytes

# Pydantic models
class TranscriptionResponse(BaseModel):
    transcription: str
    task_id: str

class SummarizationRequest(BaseModel):
    text: str

class SummarizationResponse(BaseModel):
    summary: str

class HealthResponse(BaseModel):
    status: str
    whisper_model: str
    qwen_model: str
    ollama_available: bool

# API Endpoints

@app.get("/", response_model=dict)
async def root():
    """Root endpoint"""
    return {
        "message": "Voice3D Summary API",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "transcribe": "/api/transcribe",
            "summarize": "/api/summarize"
        }
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    ollama_available = summarization_service.check_availability()
    
    return {
        "status": "healthy" if ollama_available else "degraded",
        "whisper_model": os.getenv('WHISPER_MODEL', 'base'),
        "qwen_model": os.getenv('QWEN_MODEL', 'qwen2.5:3b'),
        "ollama_available": ollama_available
    }

@app.post("/api/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Upload audio file and get transcription
    
    Args:
        file: Audio file (webm, mp4, wav, etc.)
        
    Returns:
        Transcription text and task ID
    """
    try:
        # Validate file size
        contents = await file.read()
        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Max size: {MAX_FILE_SIZE // 1024 // 1024}MB"
            )
        
        # Generate unique filename
        task_id = str(uuid.uuid4())
        file_extension = Path(file.filename or 'audio.webm').suffix or '.webm'
        audio_path = UPLOAD_DIR / f"{task_id}{file_extension}"
        
        # Save uploaded file
        with open(audio_path, 'wb') as f:
            f.write(contents)
        
        logger.info(f"Audio file saved: {audio_path}")
        
        # Transcribe audio
        transcription = await transcription_service.transcribe(str(audio_path))
        
        # Clean up audio file
        try:
            os.remove(audio_path)
        except Exception as e:
            logger.warning(f"Failed to delete temp file: {e}")
        
        return {
            "transcription": transcription,
            "task_id": task_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Transcription endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/summarize", response_model=SummarizationResponse)
async def summarize_text(request: SummarizationRequest):
    """
    Generate AI summary from text
    
    Args:
        request: Text to summarize
        
    Returns:
        Markdown formatted summary
    """
    try:
        if not request.text or len(request.text.strip()) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        # Generate summary
        summary = await summarization_service.summarize(request.text)
        
        return {
            "summary": summary
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Summarization endpoint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    logger.info("Starting Voice3D Summary API...")
    
    # Pre-load Whisper model
    try:
        transcription_service.load_model()
        logger.info("Whisper model pre-loaded")
    except Exception as e:
        logger.error(f"Failed to pre-load Whisper model: {e}")
    
    # Check Ollama availability
    if summarization_service.check_availability():
        logger.info("Ollama is available and ready")
    else:
        logger.warning("Ollama is not available. Please start Ollama and pull the model.")

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Shutting down Voice3D Summary API...")
    
    # Clean up any remaining temp files
    try:
        for file in UPLOAD_DIR.glob("*"):
            if file.is_file():
                file.unlink()
    except Exception as e:
        logger.error(f"Cleanup error: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
