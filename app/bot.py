import asyncio
import os
from io import BytesIO
from collections import defaultdict

import httpx
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart, Command
from aiogram.types import Message, ReplyKeyboardMarkup, KeyboardButton, BufferedInputFile, InlineKeyboardMarkup, InlineKeyboardButton
from dotenv import load_dotenv

load_dotenv()
TOKEN = os.getenv("BOT_TOKEN", "").strip()
API = os.getenv("API_BASE_URL", "http://127.0.0.1:8000").rstrip("/")
if not TOKEN:
    raise RuntimeError("BOT_TOKEN is missing. Add it to your .env file or hosting environment variables.")

bot = Bot(TOKEN)
dp = Dispatcher()
pdf_sessions = defaultdict(list)
ocr_mode = set()

keyboard = ReplyKeyboardMarkup(keyboard=[
    [KeyboardButton(text="🎨 Poster"), KeyboardButton(text="📝 Image to Text")],
    [KeyboardButton(text="📄 Image to PDF"), KeyboardButton(text="ℹ️ Help")]
], resize_keyboard=True)

@dp.message(CommandStart())
async def start(message: Message):
    await message.answer(
        "بەخێربێیت بۆ Skilled Study Bot!\n\n"
        "🎨 Poster — دروستکردنی پۆستەر\n"
        "📝 Image to Text — دەرهێنانی دەق لە وێنە\n"
        "📄 Image to PDF — کۆکردنەوەی وێنەکان بۆ PDF",
        reply_markup=keyboard
    )

@dp.message(F.text == "ℹ️ Help")
@dp.message(Command("help"))
async def help_cmd(message: Message):
    await message.answer(
        "فەرمانەکان:\n"
        "/poster — ڕێنمایی پۆستەر\n"
        "/makeposter | ناونیشان | دەق — دروستکردنی پۆستەر\n"
        "/ocr — پاشان وێنە بنێرە بۆ OCR\n"
        "/sorani_ocr — ڕێنمایی دەرهێنانی دەقی سۆرانی بە Claude\n"
        "/pdf_start — دەستپێکردنی کۆکردنەوەی وێنە\n"
        "/pdf_done — دروستکردنی PDF لە وێنەکان"
    )

@dp.message(F.text == "🎨 Poster")
@dp.message(Command("poster"))
async def poster_help(message: Message):
    # Open the visual editor instead of showing the old /makeposter text format.
    editor_keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🎨 Open Poster Studio", url=f"{API}/")]
    ])
    await message.answer(
        "🎨 Poster Studio\n\n"
        "قالب هەڵبژێرە یان وێنەی خۆت وەک پاشبنەما باربکە، "
        "پاشان دەستکاری پۆستەرەکەت بکە و بە PNG دایبگرە.",
        reply_markup=editor_keyboard
    )

@dp.message(Command("makeposter"))
async def make_poster(message: Message):
    raw = (message.text or "").partition(" ")[2]
    parts = [p.strip() for p in raw.split("|", 2)]
    if len(parts) < 3:
        await message.answer("فۆرمات:\n/makeposter | ناونیشان | دەقی پۆستەر")
        return
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(f"{API}/api/poster", data={
                "title": parts[1], "body": parts[2], "template": "blue", "watermark": "@skilled_study"
            })
            response.raise_for_status()
        await message.answer_document(BufferedInputFile(response.content, filename="skilled-study-poster.png"))
    except Exception as exc:
        await message.answer(f"نەتوانرا پۆستەر دروست بکرێت: {exc}")

@dp.message(Command("ocr"))
@dp.message(F.text == "📝 Image to Text")
async def ocr_start(message: Message):
    ocr_mode.add(message.from_user.id)
    await message.answer("ئێستا وێنەکە بنێرە. زمانی OCR لەم وەشانەدا English ـە.")


@dp.message(Command("sorani_ocr"))
async def sorani_ocr_help(message: Message):
    prompt = "سڵاو کڵاودی دەزانم تۆ باشتریین ئامرازی بۆ دەرهێنانی دەق لە وێنە ئەوجە سەیری ئەو وێنانە یان پدف بکە کە ناردوومە دەمەوێ بەبێ هیچ هەڵەیەک بیکەی ، ئەگەر هەر شوێنێک ڕوون نەبوو پێم بلێ.\n\nدەست پێبکە"
    await message.answer(
        "بۆ دەرهێنانی دەقی کوردی سۆرانی، OCR ـی ئێستای Bot پشتگیرییەکی دڵنیای نییە.\n\n"
        "١. بچۆ بۆ https://claude.ai/\n"
        "٢. New Chat بکەرەوە.\n"
        "٣. لە Attachment وێنەکان یان PDF ـەکە باربکە.\n"
        "٤. ئەم پرۆمپتە بنێرە:\n\n" + prompt +
        "\n\nتێبینی: فایلەکە دەبێت خۆت لە Claude باربکەیت؛ Bot ناتوانێت بە شێوەی خۆکار بینێرێت."
    )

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
                response = await client.post(f"{API}/api/image-to-text",
                    files={"file": ("image.jpg", data, "image/jpeg")},
                    data={"language": "eng"})
                response.raise_for_status()
            text = response.json().get("text", "")
            await message.answer(text[:4000] if text else "هیچ دەقێکی ڕوون نەدۆزرایەوە. ئەگەر وێنەکە بە کوردی سۆرانییە، /sorani_ocr بنووسە بۆ ڕێنمایی Claude.")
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
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
