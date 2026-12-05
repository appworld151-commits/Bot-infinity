import asyncio
import os
from io import BytesIO
from collections import defaultdict

import httpx
import uvicorn
from app.main import app as web_app
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart, Command
from aiogram.types import Message, ReplyKeyboardMarkup, KeyboardButton, BufferedInputFile, InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo
from dotenv import load_dotenv

load_dotenv()
TOKEN = (os.getenv("TELEGRAM_BOT_TOKEN") or os.getenv("BOT_TOKEN") or "").strip()
API = os.getenv("API_BASE_URL", "https://infinity-bot-0c51.fadehost.app").rstrip("/")
if not TOKEN:
    raise RuntimeError("TELEGRAM_BOT_TOKEN (or BOT_TOKEN) is missing. Add your Telegram bot token to the hosting environment variables.")

bot = Bot(TOKEN)
dp = Dispatcher()
pdf_sessions = defaultdict(list)
ocr_mode = set()

keyboard = ReplyKeyboardMarkup(keyboard=[
    [KeyboardButton(text="🎨 Poster", web_app=WebAppInfo(url=f"{API}/")), KeyboardButton(text="📝 Image to Text")],
    [KeyboardButton(text="📄 Image to PDF"), KeyboardButton(text="ℹ️ Help")]
], resize_keyboard=True)

@dp.message(CommandStart())
async def start(message: Message):
    await message.answer(
        "بەخێربێیت بۆ Skilled Study Bot!\n\n"
        "🎨 Poster — کردنەوەی دەستکاریکەری پۆستەر\n"
        "📝 Image to Text — دەرهێنانی دەق لە وێنە\n"
        "📄 Image to PDF — کۆکردنەوەی وێنەکان بۆ PDF",
        reply_markup=keyboard
    )

@dp.message(F.text == "ℹ️ Help")
@dp.message(Command("help"))
async def help_cmd(message: Message):
    await message.answer(
        "فەرمانەکان:\n"
        "/poster — کردنەوەی Poster Editor\n"
        "/ocr — پاشان وێنە بنێرە بۆ OCR\n"
        "/sorani_ocr — ڕێنمایی دەرهێنانی دەقی سۆرانی\n"
        "/pdf_start — دەستپێکردنی کۆکردنەوەی وێنە\n"
        "/pdf_done — دروستکردنی PDF لە وێنەکان"
    )

@dp.message(Command("poster"))
@dp.message(F.text == "🎨 Poster")
async def poster_help(message: Message):
    editor_keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🎨 کردنەوەی Poster Editor", web_app=WebAppInfo(url=f"{API}/"))]
    ])
    await message.answer(
        "🎨 Poster Editor\n\n"
        "قاڵبی دڵخوازت هەڵبژێرە، وێنە و دەق زیاد بکە و پۆستەرەکەت بە PNG دابگرە.",
        reply_markup=editor_keyboard
    )

@dp.message(Command("ocr"))
@dp.message(F.text == "📝 Image to Text")
async def ocr_start(message: Message):
    ocr_mode.add(message.from_user.id)
    await message.answer("ئێستا وێنەکە بنێرە. زمانی OCR لەم وەشانەدا English ـە.")

@dp.message(Command("sorani_ocr"))
async def sorani_ocr_help(message: Message):
    prompt = "تکایە دەقی ناو ئەم وێنەیە بە وردی دەربهێنە و هیچ بەشێک مەگۆڕە."
    await message.answer("بۆ دەرهێنانی دەقی کوردی سۆرانی، وێنەکە لە Claude باربکە و ئەم داواکارییە بنێرە:\n\n" + prompt + "\n\nhttps://claude.ai/")

@dp.message(Command("pdf_start"))
@dp.message(F.text == "📄 Image to PDF")
async def pdf_start(message: Message):
    pdf_sessions[message.from_user.id] = []
    await message.answer("وێنەکان یەک بە یەک بنێرە، پاشان /pdf_done بنووسە.")

@dp.message(F.photo)
async def photo_handler(message: Message):
    user_id = message.from_user.id
    photo = message.photo[-1]
    tg_file = await bot.get_file(photo.file_id)
    stream = BytesIO()
    await bot.download_file(tg_file.file_path, destination=stream)
    data = stream.getvalue()
    if user_id in ocr_mode:
        try:
            async with httpx.AsyncClient(timeout=90) as client:
                response = await client.post(f"{API}/api/image-to-text", files={"file": ("image.jpg", data, "image/jpeg")}, data={"language": "eng"})
                response.raise_for_status()
            extracted = response.json().get("text", "")
            await message.answer(extracted[:4000] if extracted else "هیچ دەقێکی ڕوون نەدۆزرایەوە.")
        except Exception as exc:
            await message.answer(f"OCR بەردەست نییە: {exc}")
        finally:
            ocr_mode.discard(user_id)
        return
    if user_id in pdf_sessions:
        pdf_sessions[user_id].append(data)
        await message.answer(f"وێنە وەرگیرا. ژمارەی وێنەکان: {len(pdf_sessions[user_id])}\nبۆ کۆتایی /pdf_done بنووسە.")
        return
    await message.answer("بۆ دەرهێنانی دەق /ocr بنووسە، بۆ PDF /pdf_start بنووسە.")

@dp.message(Command("pdf_done"))
async def pdf_done(message: Message):
    items = pdf_sessions.get(message.from_user.id, [])
    if not items:
        await message.answer("هیچ وێنەیەک وەرنەگیراوە. سەرەتا /pdf_start بنووسە.")
        return
    try:
        files = [("files", (f"page-{i+1}.jpg", data, "image/jpeg")) for i, data in enumerate(items)]
        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post(f"{API}/api/image-to-pdf", files=files)
            response.raise_for_status()
        await message.answer_document(BufferedInputFile(response.content, filename="skilled-study.pdf"))
        pdf_sessions.pop(message.from_user.id, None)
    except Exception as exc:
        await message.answer(f"نەتوانرا PDF دروست بکرێت: {exc}")

async def main():
    # Run the FastAPI web app and Telegram polling together in one container.
    port = int(os.getenv("PORT", "8080"))
    config = uvicorn.Config(web_app, host="0.0.0.0", port=port, log_level="info")
    server = uvicorn.Server(config)
    await asyncio.gather(
        dp.start_polling(bot),
        server.serve(),
    )

if __name__ == "__main__":
    asyncio.run(main())
