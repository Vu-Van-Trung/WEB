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

async def summarize_content(text_full: str) -> str:
    """
    Summarizes text. Implementation of 'Map-Reduce' for large files.
    """
    if not text_full.strip():
        return ""

    # Strategy:
    # 1. If length < 8000 chars -> Direct Summary
    # 2. If length > 8000 chars -> Chunk -> Summarize Chunks -> Final Summary

    if len(text_full) < 8000:
        return await _summarize_direct(text_full)
    
    # Chunking Strategy (Simple split by len)
    chunk_size = 6000
    chunks = [text_full[i:i+chunk_size] for i in range(0, len(text_full), chunk_size)]
    
    print(f"Processing large file: {len(chunks)} chunks...")
    
    partial_summaries = []
    for i, chunk in enumerate(chunks):
        print(f"Summarizing chunk {i+1}/{len(chunks)}...")
        # Add basic context prompt for chunks
        chunk_prompt = f"Hãy tóm tắt ngắn gọn đoạn văn bản sau (Phần {i+1}/{len(chunks)}): \n\n {chunk}"
        try:
            resp = await model.generate_content_async(chunk_prompt)
            partial_summaries.append(resp.text)
        except Exception as e:
            print(f"Error on chunk {i}: {e}")
            continue

    # Final Pass
    combined_text = "\n".join(partial_summaries)
    print("Generating final summary...")
    return await _summarize_direct(combined_text, is_final=True)

async def _summarize_direct(text: str, is_final: bool = False) -> str:
    prompt_type = "Tổng hợp các bản tóm tắt thành phần thành một bài tóm tắt hoàn chỉnh, mạch lạc" if is_final else "Tóm tắt các ý chính"
    
    prompt = f"""
    Bạn là một trợ lý học tập thông minh (AI Study Buddy). 
    Nhiệm vụ: {prompt_type}.
    
    Yêu cầu:
    - Sử dụng các gạch đầu dòng và tiêu đề rõ ràng (Markdown).
    - Tập trung vào các định nghĩa, khái niệm chính va ví dụ.
    - Ngôn ngữ: Tiếng Việt.
    
    Văn bản:
    {text}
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

async def ask_gemini(context: str, question: str) -> str:
    """
    Answers user questions based on the provided document context.
    """
    if not context or not question:
        return "Vui lòng cung cấp ngữ cảnh và câu hỏi."

    prompt = f"""
    Bạn là AI Study Buddy. Dựa vào nội dung tài liệu dưới đây, hãy trả lời câu hỏi của người dùng một cách ngắn gọn, dễ hiểu.
    Nếu thông tin không có trong tài liệu, hãy nói rõ là không tìm thấy.

    Tài liệu:
    {context[:10000]}  # Limit context window

    Câu hỏi:
    {question}
    """
    
    try:
        response = await model.generate_content_async(prompt)
        return response.text
    except Exception as e:
        return f"Lỗi: {str(e)}"
