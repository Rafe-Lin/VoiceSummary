import os
import logging
from pathlib import Path
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)

class TranscriptionService:
    def __init__(self):
        self.model = None
        self.model_size = os.getenv('WHISPER_MODEL', 'base')
        self.device = os.getenv('WHISPER_DEVICE', 'cpu')
        self.compute_type = os.getenv('WHISPER_COMPUTE_TYPE', 'int8')
        
    def load_model(self):
        """Lazy load Whisper model"""
        if self.model is None:
            logger.info(f"Loading Whisper model: {self.model_size} on {self.device}")
            try:
                self.model = WhisperModel(
                    self.model_size,
                    device=self.device,
                    compute_type=self.compute_type,
                    download_root=None,  # Uses default cache
                    num_workers=1
                )
                logger.info("Whisper model loaded successfully")
            except Exception as e:
                logger.error(f"Failed to load Whisper model: {e}")
                raise
                
    async def transcribe(self, audio_path: str) -> str:
        """
        Transcribe audio file to text
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            Transcribed text
        """
        try:
            # Ensure model is loaded
            self.load_model()
            
            logger.info(f"Transcribing audio: {audio_path}")
            
            # Transcribe with faster-whisper
            segments, info = self.model.transcribe(
                audio_path,
                language="zh",  # Chinese - change if needed
                beam_size=5,
                vad_filter=True,  # Voice activity detection
                vad_parameters=dict(
                    min_silence_duration_ms=500
                )
            )
            
            # Combine all segments
            transcription = " ".join([segment.text for segment in segments])
            
            logger.info(f"Transcription complete. Language: {info.language}, "
                       f"Duration: {info.duration:.2f}s")
            
            return transcription.strip()
            
        except Exception as e:
            logger.error(f"Transcription error: {e}")
            raise Exception(f"Failed to transcribe audio: {str(e)}")

# Singleton instance
transcription_service = TranscriptionService()
