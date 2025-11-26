import { GoogleGenAI } from "@google/genai";
import { Template, Submission } from '../types';

export const mergeExcelSubmissions = async (
  template: Template,
  submissions: Submission[],
  originalHeaders: string[] = []
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please set process.env.API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare data for AI
  const datasets = submissions.map(s => ({
    submitter: s.guestName,
    data: s.jsonData
  }));

  const prompt = `
    你是一个专业的数据合并助手。
    
    任务：将不同用户提交的表格数据（JSON格式）汇总并映射到目标表头结构中。
    
    任务信息：
    - 任务标题：${template.title}
    - 目标表头 (Target Headers): ${JSON.stringify(originalHeaders)}
    
    输入数据 (各用户提交的数据集):
    ${JSON.stringify(datasets)}
    
    要求：
    1. 输出一个单一的 JSON 对象数组。
    2. **严格对齐表头**：请确保结果中的每个对象主要包含 "目标表头" 中的字段。
    3. **数据映射**：如果用户提交的字段名与目标表头略有不同（例如 "姓名" vs "名字"），请根据语义自动修正为目标表头名称。
    4. **添加来源**：请在数据中新增一个字段 "提交人" (如果目标表头中没有该列，请把它放在最后)。
    5. **保留所有数据**：不要遗漏任何有效行。
    6. **只输出纯 JSON 字符串**，不要包含 Markdown 格式，不要包含任何解释。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    
    let text = response.text || "[]";
    
    // Cleanup formatting if AI adds markdown code blocks
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return text;
  } catch (error) {
    console.error("AI Merge Error:", error);
    throw new Error("AI合并请求失败，请检查网络或API Key。");
  }
};