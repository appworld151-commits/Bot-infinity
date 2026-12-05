# Skilled Study Poster Bot — v2

A GitHub-ready starter for a Telegram bot and web app.

## Included
- Poster template chooser and browser-based poster editor
- Editable title, text sections, boxes, bullets, text color and background
- Add shapes, photo, extra logo, watermark and username
- Automatically includes the uploaded INFINITY SCIENCE 12 and Skilled Study logos on posters (both can be toggled in the website editor)
- PNG export from the website
- Image to Text (OCR through Tesseract for English and Arabic; Sorani fallback guide using Claude)
- Multiple Images to PDF
- Telegram bot with poster, OCR and image-to-PDF flows
- FastAPI backend and Render deployment configuration

**There is no admin-code feature.**

## Local setup (Windows)

1. Install Python 3.11 or newer.
2. Extract this project.
3. Open the folder in VS Code.
4. Open Terminal and run:

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

5. Open `.env` and add your Telegram token from BotFather:

```env
BOT_TOKEN=your_token_here
API_BASE_URL=http://127.0.0.1:8000
```

6. Start the website/API:

```powershell
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000

7. In a second VS Code terminal, start Telegram:

```powershell
python -m app.bot
```

## OCR setup

Image-to-text needs Tesseract OCR installed on the machine/server. The app uses English OCR by default and can request Arabic OCR if the `ara` language pack is installed. Kurdish Sorani OCR is not claimed as supported by this build. The website offers a Claude.ai fallback guide and copyable Sorani prompt; Telegram users can send `/sorani_ocr`. The user must upload the image/PDF to Claude manually.

For Render, use the included `Dockerfile` so Tesseract is installed in the container.

## GitHub

1. Create a repository: `skilled-study-poster-bot`
2. Extract the ZIP.
3. Upload the **contents** of this folder to the repository.
4. Never upload `.env`, passwords or bot tokens.
5. Commit the files.

## Online hosting

Deploy the repository to a provider that supports:
- one persistent Web Service for FastAPI
- one always-on Background Worker for Telegram polling

The included `render.yaml` defines both services. Set `BOT_TOKEN` and `API_BASE_URL` in the hosting dashboard. A free hosting plan may sleep or have limits, so it may not provide guaranteed 24/7 uptime. Choose an always-on plan for continuous operation.

## Notes

- Website poster editing and PNG export run in the browser.
- The Telegram bot creates a poster from text using the backend's standard poster renderer.
- The two supplied channel logos are bundled in `app/static/assets/` and automatically included in website and Telegram-generated posters. The website editor lets you toggle each logo on/off.
- This is v2 starter code and should be tested with your own fonts, logos and real Telegram token before public launch.
