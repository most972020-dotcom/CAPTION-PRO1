import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
app.use(express.static(distDir));

app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'CAPTION PRO' }));
app.post('/api/ai/edit-plan', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'أضف GEMINI_API_KEY في إعدادات الأسرار (Secrets).' });
    const { idea, duration = 30, platform = 'ريلز عمودي' } = req.body || {};
    if (!idea || typeof idea !== 'string') return res.status(400).json({ error: 'اكتب فكرة الفيديو أولاً.' });
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `أنت مساعد مونتاج داخل CAPTION PRO. أنشئ خطة مونتاج عربية عملية قابلة للتعديل. الفكرة: ${idea}. المدة: ${duration} ثانية. المنصة: ${platform}. أعد JSON فقط بالشكل {"title":"...","hook":"...","scenes":[{"time":"0-5 ث","visual":"وصف اللقطة","text":"النص الظاهر","transition":"الانتقال","audio":"اقتراح الصوت"}],"caption":"وصف للنشر","notes":["..."]}. لا تخترع ملفات وسائط أو تدّعِ تنفيذ المونتاج.`
    });
    const text = response.text || '';
    res.json({ plan: text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'تعذر إنشاء خطة المونتاج الآن. تحقق من إعدادات Gemini API.' });
  }
});

app.get('*', (req, res, next) => { if (req.path.startsWith('/api/')) return next(); res.sendFile(path.join(distDir, 'index.html')); });

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`CAPTION PRO server listening on ${port}`));
