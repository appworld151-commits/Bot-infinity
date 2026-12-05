from io import BytesIO
import os
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageDraw, ImageFont

app = FastAPI(title="Skilled Study Poster Bot", version="2.0.0")
BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/", response_class=HTMLResponse)
async def home():
    return (STATIC_DIR / "index.html").read_text(encoding="utf-8")


def get_font(size: int):
    paths = [
        os.getenv("POSTER_FONT", ""),
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "C:/Windows/Fonts/arial.ttf",
    ]
    for path in paths:
        if path and Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def make_bot_poster(title: str, body: str, template: str = "blue", watermark: str = "@skilled_study"):
    palettes = {
        "blue": ("#eef5ff", "#173b70", "#2e6db4"),
        "green": ("#eff8f1", "#174b35", "#3b8b63"),
        "paper": ("#fffdf7", "#292929", "#a56b2a"),
        "dark": ("#172235", "#ffffff", "#638fce"),
        "purple": ("#f5f0ff", "#4b327c", "#8664c5"),
    }
    bg, ink, accent = palettes.get(template, palettes["blue"])
    w, h, pad = 1080, 1350, 64
    im = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((25, 25, w-25, h-25), radius=30, outline=accent, width=5)
    d.rounded_rectangle((pad, 70, w-pad, 265), radius=28, fill=accent)
    title_font, body_font, small_font = get_font(58), get_font(37), get_font(24)
    d.text((w//2, 165), title[:38] or "Skilled Study", font=get_font(46), fill="#ffffff", anchor="mm")
    # Channel branding: both uploaded logos are included in every Telegram poster.
    logo_dir = STATIC_DIR / "assets"
    try:
        infinity = Image.open(logo_dir / "infinity-science-12.png").convert("RGBA")
        infinity.thumbnail((145, 145))
        im.paste(infinity, (pad + 8, 92), infinity)
    except Exception:
        pass
    try:
        skilled = Image.open(logo_dir / "skilled-study-logo.png").convert("RGBA")
        skilled.thumbnail((112, 112))
        im.paste(skilled, (w - pad - 120, 110), skilled)
    except Exception:
        pass
    sections = [s.strip() for s in body.split("\n\n") if s.strip()] or ["دەقەکەت لێرە بنووسە"]
    count = min(len(sections), 5)
    gap = 22
    box_h = min(260, (h-390-gap*(count-1))//count)
    y = 305
    for section in sections[:5]:
        y2 = min(y+box_h, h-95)
        d.rounded_rectangle((pad, y, w-pad, y2), radius=22,
                            fill="#ffffff" if template != "dark" else "#25354e",
                            outline=accent, width=3)
        lines, current = [], ""
        for word in section.replace("\n", " ").split():
            candidate = (current + " " + word).strip()
            if d.textbbox((0,0), candidate, font=body_font)[2] < w-2*pad-55:
                current = candidate
            else:
                lines.append(current); current = word
        if current: lines.append(current)
        ty = y+28
        for line in lines[:max(1, (box_h-40)//48)]:
            d.text((w-pad-28, ty), line, font=body_font, fill=ink, anchor="ra")
            ty += 48
        y = y2+gap
    d.text((w//2, h-58), watermark[:80], font=small_font, fill=accent, anchor="mm")
    out = BytesIO()
    im.save(out, format="PNG")
    out.seek(0)
    return out


@app.post("/api/poster")
async def poster(title: str = Form("Skilled Study"), body: str = Form(""),
                 template: str = Form("blue"), watermark: str = Form("@skilled_study")):
    out = make_bot_poster(title, body, template, watermark)
    return StreamingResponse(out, media_type="image/png",
        headers={"Content-Disposition": 'attachment; filename="skilled-study-poster.png"'})


@app.post("/api/image-to-pdf")
async def image_to_pdf(files: list[UploadFile] = File(...)):
    if not files:
        raise HTTPException(400, "Upload at least one image.")
    pages = []
    try:
        for item in files:
            pages.append(Image.open(BytesIO(await item.read())).convert("RGB"))
        output = BytesIO()
        pages[0].save(output, format="PDF", save_all=True, append_images=pages[1:])
        output.seek(0)
        return StreamingResponse(output, media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="skilled-study-images.pdf"'})
    except Exception as exc:
        raise HTTPException(400, f"Could not convert images: {exc}")


@app.post("/api/image-to-text")
async def image_to_text(file: UploadFile = File(...), language: str = Form("eng")):
    allowed = {"eng", "ara"}
    if language not in allowed:
        language = "eng"
    try:
        import pytesseract
        command = os.getenv("TESSERACT_CMD", "").strip()
        if command:
            pytesseract.pytesseract.tesseract_cmd = command
        image = Image.open(BytesIO(await file.read())).convert("RGB")
        extracted = pytesseract.image_to_string(image, lang=language).strip()
        return {"text": extracted, "language": language}
    except Exception as exc:
        raise HTTPException(503, f"OCR is unavailable. Check Tesseract installation and language data. {exc}")


@app.get("/health")
async def health():
    return {"status": "ok", "app": "Skilled Study Poster Bot", "version": "2.0.0"}
