from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Body, Depends, status
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from core.file_handler import extract_text, chunk_text
from core.ai_logic import summarize_content, generate_quiz, ask_gemini
from core.auth_handler import authenticate_user, create_access_token, get_password_hash, save_user, get_current_user, load_users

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
            # FULL PROCESS: Let ai_logic.py handle chunking for large files now
            # process_text = full_text[:6000] <-- OLD
            process_text = full_text # New: Pass everything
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

# --- AUTH ENDPOINTS ---
@app.post("/token")
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user["username"]})
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/register")
async def register(username: str = Form(...), password: str = Form(...)):
    users = load_users()
    if username in users:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_pass = get_password_hash(password)
    save_user(username, hashed_pass)
    return {"message": "User created successfully"}

@app.get("/users/me")
async def read_users_me(current_user: str = Depends(get_current_user)):
    return {"username": current_user}

@app.post("/chat")
async def chat_with_ai(
    question: str = Body(...),
    context: str = Body(...)
):
    try:
        answer = await ask_gemini(context, question)
        return {"answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/files")
async def list_files():
    try:
        files = []
        if os.path.exists(UPLOAD_DIR):
            for f in os.listdir(UPLOAD_DIR):
                path = os.path.join(UPLOAD_DIR, f)
                if os.path.isfile(path):
                    files.append({
                        "name": f,
                        "size": os.path.getsize(path),
                        "created": os.path.getctime(path)
                    })
        return JSONResponse(content={"files": files})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
