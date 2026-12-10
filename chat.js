export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, history = [] } = req.body;
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const TAVILY_API_KEY = process.env.TAVILY_API_KEY;

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên Vercel' });
  }

  try {
    // 1. Tìm kiếm thông tin mới nhất qua Tavily để đảm bảo chính xác
    let searchContext = '';
    if (TAVILY_API_KEY) {
      try {
        const tavilyRes = await fetch('https://api.tavily.com/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: TAVILY_API_KEY,
            query: prompt,
            search_depth: 'basic',
            max_results: 3
          })
        });
        const tavilyData = await tavilyRes.json();
        if (tavilyData.results && tavilyData.results.length > 0) {
          searchContext = tavilyData.results
            .map(r => `- ${r.title}: ${r.content}`)
            .join('\n');
        }
      } catch (e) {
        console.error('Lỗi tìm kiếm Tavily:', e);
      }
    }

    // 2. Gọi Gemini API (model gemini-3.5-flash-lite)
    const systemInstruction = `Bạn là trợ lý AI thông minh, thân thiện. Trả lời trực tiếp vào trọng tâm câu hỏi, ngắn gọn, rõ ràng, dễ hiểu. Không tự ý thêm trích dẫn nguồn hay lời chào rườm rà. Hôm nay là năm 2026.${
      searchContext ? `\n\nThông tin tham khảo mới nhất từ web:\n${searchContext}` : ''
    }`;

    const contents = [
      ...history,
      { role: 'user', parts: [{ text: prompt }] }
    ];

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({ error: data.error?.message || 'Lỗi từ Gemini API' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Xin lỗi, mình chưa có câu trả lời.';
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Lỗi máy chủ: ' + error.message });
  }
}