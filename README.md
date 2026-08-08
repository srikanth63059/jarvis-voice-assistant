# JARVIS Voice Assistant — React + FastAPI

A runnable voice-first AI assistant web application.

## Features
- Voice input using the browser Web Speech API
- AI responses through a FastAPI backend
- Browser text-to-speech for spoken replies
- Futuristic JARVIS-style interface
- Conversation history in the browser
- Stop speaking / interrupt button
- Quick commands for time, date, and clearing the chat
- API key stays on the backend

## Requirements
- Node.js 18+
- Python 3.10+
- An OpenAI API key
- Chrome or Edge recommended for browser speech recognition

## 1. Backend

```bash
cd backend
python -m venv .venv
```

Windows:
```bash
.venv\Scripts\activate
```

macOS/Linux:
```bash
source .venv/bin/activate
```

Install dependencies:
```bash
pip install -r requirements.txt
```

Create `.env` from `.env.example` and add your API key.

Start:
```bash
uvicorn main:app --reload --port 8000
```

## 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open the URL printed by Vite, usually:
https://jarvis-voice-assistant-two.vercel.app

## How to use
1. Allow microphone access.
2. Click the microphone/orb.
3. Speak naturally.
4. JARVIS transcribes your speech and sends it to the backend.
5. The answer is spoken automatically.

## Important
The browser SpeechRecognition API is not equally supported in every browser. Chrome/Edge generally provide the best experience.

For production, replace browser speech recognition/TTS with a streaming realtime voice service if you need lower latency and more natural interruption handling.
