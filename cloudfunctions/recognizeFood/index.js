const https = require('https');

// DASHSCOPE_API_KEY must be set via WeChat Cloud Console:
// Cloud Console → Cloud Functions → recognizeFood → Environment Variables
const API_KEY = process.env.DASHSCOPE_API_KEY || '';
const API_HOST = 'dashscope.aliyuncs.com';
const API_PATH = '/compatible-mode/v1/chat/completions';
const MODEL = 'qwen-vl-plus';

const SYSTEM_PROMPT = `你是一个专业的营养师和食物识别专家。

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

function callDashScope(imageBase64, mimeType) {
  return new Promise((resolve, reject) => {
    const dataUrl = `data:${mimeType || 'image/jpeg'};base64,${imageBase64}`;

    const body = JSON.stringify({
      model: MODEL,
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

    const options = {
      hostname: API_HOST,
      port: 443,
      path: API_PATH,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Length': Buffer.byteLength(body),
      },
      timeout: 20000,
    };

    const req = https.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => { raw += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.error) {
            const errMsg = parsed.error.message || parsed.error.code || JSON.stringify(parsed.error);
            reject(new Error(`AI 服务错误: ${errMsg}`));
            return;
          }
          if (!parsed.choices || !parsed.choices.length) {
            reject(new Error('AI 返回异常，请重试'));
            return;
          }
          const content = parsed.choices[0].message.content || '';
          resolve(content);
        } catch (e) {
          reject(new Error('API 返回解析失败'));
        }
      });
    });

    req.on('error', (e) => reject(new Error(`网络错误: ${e.message}`)));
    req.on('timeout', () => { req.destroy(); reject(new Error('AI 请求超时，请重试')); });
    req.write(body);
    req.end();
  });
}

function parseAIResponse(text) {
  try { return JSON.parse(text); } catch {}

  const mdMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (mdMatch) {
    try { return JSON.parse(mdMatch[1].trim()); } catch {}
  }

  const objMatch = text.match(/\{[\s\S]*"foods"[\s\S]*\}/);
  if (objMatch) {
    try { return JSON.parse(objMatch[0]); } catch {}
  }

  return { foods: [] };
}

exports.main = async (event) => {
  const { imageBase64, mimeType } = event;

  if (!imageBase64) {
    return { success: false, error: '未收到图片', foods: [] };
  }

  if (!API_KEY) {
    return {
      success: false,
      error: 'AI API Key 未配置',
      hint: '配置步骤：\n1. 打开微信云开发控制台\n2. 云函数 → recognizeFood → 环境变量\n3. 添加 DASHSCOPE_API_KEY，值为阿里云 DashScope API Key\n4. 重新部署云函数',
      foods: [],
    };
  }

  try {
    const responseText = await callDashScope(imageBase64, mimeType);
    const result = parseAIResponse(responseText);
    const foods = (result.foods || []).map((f, i) => ({
      id: `ai_${Date.now()}_${i}`,
      name: String(f.name || '未知食物'),
      portion: String(f.portion || '1份'),
      calories: Math.round(Number(f.calories) || 0),
      protein: Math.round((Number(f.protein) || 0) * 10) / 10,
      carbs: Math.round((Number(f.carbs) || 0) * 10) / 10,
      fat: Math.round((Number(f.fat) || 0) * 10) / 10,
    }));

    return { success: true, foods };
  } catch (err) {
    return { success: false, error: err.message || 'AI 识别失败', foods: [] };
  }
};
