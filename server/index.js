require('dotenv').config();

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const OpenAI = require('openai').default;
const fs = require('fs');
const path = require('path');

// ===== Config =====
const PORT = process.env.PORT || 3456;

// AI Provider — defaults to Qwen (通义千问), swap via env vars:
//   AI_PROVIDER=qwen    → DashScope (通义千问)
//   AI_PROVIDER=openai  → OpenAI
//   AI_PROVIDER=glm     → 智谱 GLM-4V
//   AI_PROVIDER=custom  → any OpenAI-compatible endpoint
const provider = process.env.AI_PROVIDER || 'qwen';

const providerConfigs = {
  qwen: {
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: process.env.DASHSCOPE_API_KEY || '',
    model: process.env.AI_MODEL || 'qwen-vl-plus',
  },
  openai: {
    baseURL: 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o',
  },
  glm: {
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
    apiKey: process.env.GLM_API_KEY || '',
    model: process.env.AI_MODEL || 'glm-4v',
  },
  custom: {
    baseURL: process.env.CUSTOM_BASE_URL || '',
    apiKey: process.env.CUSTOM_API_KEY || '',
    model: process.env.AI_MODEL || 'qwen-vl-plus',
  },
};

const config = providerConfigs[provider] || providerConfigs.qwen;

if (!config.apiKey) {
  console.error(`❌ Missing API key for provider "${provider}". Set the corresponding env var.`);
  console.error('   See .env.example for details.');
  process.exit(1);
}

// ===== Express =====
const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Temp upload dir
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.jpg';
      cb(null, `food_${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// ===== OpenAI-compatible client =====
const client = new OpenAI({
  baseURL: config.baseURL,
  apiKey: config.apiKey,
});

// ===== System prompt for food recognition =====
const SYSTEM_PROMPT = `你是一个专业的营养师和食物识别专家。用户会提供一张食物图片。

请仔细分析图片中的所有食物，为每种食物返回营养数据。

要求：
1. 识别图片中所有食物（中餐、西餐、水果、饮品等）
2. 估算每份食物的合理份量（如 200g、1个、250ml 等）
3. 估算每份食物的热量(千卡)、蛋白质(g)、碳水(g)、脂肪(g)
4. 数据尽可能准确，基于中国常见食材和菜品的营养数据

严格按照以下 JSON 格式返回，不要包含任何其他文字：

{
  "foods": [
    {
      "name": "食物名称",
      "portion": "份量",
      "calories": 数字,
      "protein": 数字,
      "carbs": 数字,
      "fat": 数字
    }
  ]
}

如果没有识别到任何食物，返回：{"foods": []}`;

// ===== API Endpoint =====
app.post('/api/recognize-food', upload.single('image'), async (req, res) => {
  const imagePath = req.file?.path;

  if (!imagePath) {
    return res.status(400).json({ success: false, error: '未上传图片' });
  }

  try {
    // Read image as base64
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    console.log(`[AI] Sending image (${(imageBuffer.length / 1024).toFixed(1)} KB) to ${provider} (${config.model})...`);

    const startTime = Date.now();

    const completion = await client.chat.completions.create({
      model: config.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: dataUrl } },
            { type: 'text', text: '请识别图片中的食物并返回营养数据。' },
          ],
        },
      ],
      max_tokens: 2000,
      temperature: 0.1,
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    const responseText = completion.choices[0]?.message?.content || '';

    console.log(`[AI] Response received in ${elapsed}s`);
    console.log(`[AI] Raw: ${responseText.slice(0, 200)}...`);

    // Parse JSON from response (handle possible markdown wrapping)
    let result;
    try {
      // Try direct parse first
      result = JSON.parse(responseText);
    } catch {
      // Try to extract JSON from markdown code block
      const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[1].trim());
      } else {
        // Try to find JSON object
        const objMatch = responseText.match(/\{[\s\S]*"foods"[\s\S]*\}/);
        if (objMatch) {
          result = JSON.parse(objMatch[0]);
        } else {
          throw new Error('无法解析 AI 返回数据');
        }
      }
    }

    const foods = (result.foods || []).map((f) => ({
      id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(f.name || '未知食物'),
      portion: String(f.portion || '1份'),
      calories: Math.round(Number(f.calories) || 0),
      protein: Math.round((Number(f.protein) || 0) * 10) / 10,
      carbs: Math.round((Number(f.carbs) || 0) * 10) / 10,
      fat: Math.round((Number(f.fat) || 0) * 10) / 10,
    }));

    console.log(`[AI] Recognized ${foods.length} foods: ${foods.map((f) => f.name).join(', ')}`);

    res.json({ success: true, foods });
  } catch (err) {
    console.error('[AI] Error:', err.message);
    res.status(500).json({
      success: false,
      error: err.message || 'AI 识别失败',
      foods: [],
    });
  } finally {
    // Clean up uploaded file
    try { fs.unlinkSync(imagePath); } catch {}
  }
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', provider, model: config.model });
});

app.listen(PORT, () => {
  console.log(`🍽️  Food AI server running on http://localhost:${PORT}`);
  console.log(`   Provider: ${provider}  |  Model: ${config.model}`);
});
