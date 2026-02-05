import os
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    print("Warning: GEMINI_API_KEY not found in .env file.")
else:
    genai.configure(api_key=API_KEY)

# Initialize Model
# Using gemini-flash-latest (Stable 1.5 Flash) for better Free Tier quotas
model = genai.GenerativeModel('gemini-flash-latest')

async def summarize_content(text_chunk: str) -> str:
    """
    Sends text to Gemini to get a summary.
    """
    if not text_chunk.strip():
        return ""

    prompt = f"""
    Bạn là một trợ lý học tập thông minh (AI Study Buddy). 
    Hãy đọc văn bản sau và tóm tắt lại các ý chính quan trọng nhất dưới dạng Markdown.
    
    Yêu cầu:
    - Sử dụng các gạch đầu dòng và tiêu đề rõ ràng.
    - Tập trung vào các định nghĩa, khái niệm chính va ví dụ.
    - Ngôn ngữ: Tiếng Việt.
    
    Văn bản:
    {text_chunk}
    """
    
    try:
        response = await model.generate_content_async(prompt)
        return response.text
    except Exception as e:
        return f"Lỗi khi gọi AI: {str(e)}"

async def generate_quiz(text_chunk: str, num_questions: int = 5) -> str:
    """
    Generates quiz questions based on the text.
    """
    if not text_chunk.strip():
        return ""

    prompt = f"""
    Dựa trên văn bản sau, hãy tạo ra {num_questions} câu hỏi trắc nghiệm để ôn tập.
    
    Định dạng trả về (JSON Array string thuần túy, không có markdown block):
    [
        {{
            "question": "Nội dung câu hỏi?",
            "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
            "correct_index": 0,
            "explanation": "Giải thích tại sao đúng."
        }}
    ]
    
    Văn bản:
    {text_chunk}
    """
    
    try:
        response = await model.generate_content_async(prompt)
        text = response.text
        
        # Robust cleanup: Remove markdown code blocks if present
        if "```" in text:
            # Remove first occurrence of ```json or ```
            text = text.replace("```json", "").replace("```", "")
        
        # Find the start and end of the JSON array
        start_idx = text.find('[')
        end_idx = text.rfind(']')
        
        if start_idx != -1 and end_idx != -1:
            text = text[start_idx:end_idx+1]
        
        return text.strip()
    except Exception as e:
        print(f"Error calling Gemini: {e}")
        return "[]"
