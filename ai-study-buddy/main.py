import os
import shutil
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from core.file_handler import extract_text, chunk_text
from core.ai_logic import summarize_content, generate_quiz

app = FastAPI(title="AI Study Buddy API")

# CORS to allow frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads directory exists
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Serve static files (Frontend)
# Mounting the current directory to serve index.html and assets directly
app.mount("/static", StaticFiles(directory="."), name="static")

@app.get("/")
async def read_root():
    return {"message": "AI Study Buddy API is running!"}

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    task: str = Form("summary") # 'summary' or 'quiz'
):
    try:
        # 1. Save file locally
        file_path = os.path.join(UPLOAD_DIR, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # 2. Extract Text
        try:
            full_text = extract_text(file_path)
            # Limit text for demo purposes if too long or handle chunking properly
            # Reduced to 6000 chars to avoid hitting Free Tier Token Limits (TPM)
            process_text = full_text[:6000] 
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error processing file: {str(e)}")
            
        # 3. Process with AI
        result = None
        if task == "summary":
            result = await summarize_content(process_text)
        elif task == "quiz":
            result = await generate_quiz(process_text)
        else:
            result = "Unknown task"

        return {
            "filename": file.filename,
            "task": task,
            "result": result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
