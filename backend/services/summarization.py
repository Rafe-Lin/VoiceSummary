import os
import logging
import ollama

logger = logging.getLogger(__name__)

class SummarizationService:
    def __init__(self):
        self.ollama_host = os.getenv('OLLAMA_HOST', 'http://localhost:11434')
        self.model = os.getenv('QWEN_MODEL', 'qwen2.5:3b')
        self.client = ollama.Client(host=self.ollama_host)
        
    async def summarize(self, text: str) -> str:
        """
        Generate AI summary from transcribed text using Qwen via Ollama
        
        Args:
            text: Transcribed text to summarize
            
        Returns:
            Markdown formatted summary
        """
        try:
            logger.info(f"Generating summary using model: {self.model}")
            
            # Craft prompt for concise Markdown summary
            prompt = f"""請將以下的語音轉文字內容進行摘要整理，以清晰、簡潔的 Markdown 格式呈現。

要求：
1. 使用 Markdown 格式（如標題、列表、粗體等）
2. 提取關鍵要點和重要資訊
3. 保持簡潔但完整
4. 使用繁體中文
5. 如果內容有條理性，使用編號或項目符號列表

語音內容：
{text}

請提供 Markdown 格式的摘要："""
            
            # Call Ollama API
            response = self.client.chat(
                model=self.model,
                messages=[
                    {
                        'role': 'system',
                        'content': '你是一個專業的文字摘要助手，擅長將語音轉文字的內容整理成簡潔易讀的 Markdown 格式摘要。'
                    },
                    {
                        'role': 'user',
                        'content': prompt
                    }
                ],
                options={
                    'temperature': 0.7,
                    'top_p': 0.9,
                    'num_predict': 512,  # Max tokens
                }
            )
            
            summary = response['message']['content'].strip()
            
            logger.info(f"Summary generated successfully ({len(summary)} chars)")
            
            return summary
            
        except ollama.ResponseError as e:
            logger.error(f"Ollama API error: {e}")
            raise Exception(f"Failed to generate summary: {str(e)}")
        except Exception as e:
            logger.error(f"Summarization error: {e}")
            raise Exception(f"Unexpected error during summarization: {str(e)}")
    
    def check_availability(self) -> bool:
        """Check if Ollama is available and model is loaded"""
        try:
            # List available models
            models = self.client.list()
            model_names = [model['name'] for model in models['models']]
            
            if self.model in model_names:
                logger.info(f"Model {self.model} is available")
                return True
            else:
                logger.warning(f"Model {self.model} not found. Available models: {model_names}")
                return False
                
        except Exception as e:
            logger.error(f"Failed to connect to Ollama: {e}")
            return False

# Singleton instance
summarization_service = SummarizationService()
