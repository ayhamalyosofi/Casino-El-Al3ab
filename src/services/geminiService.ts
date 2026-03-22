import { GoogleGenAI } from "@google/genai";
import { Question, RoundCategory } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateQuestions(category: RoundCategory, count: number = 5): Promise<Question[]> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `Generate ${count} trivia questions for a casino game in the category: "${category}".
  ${category === 'visuals' ? 'For this category, the "content" field MUST be a high-quality public image URL of a country flag, company logo, or famous brand. The "answer" should be the name of the entity in the image.' : ''}
  The output must be a JSON array of objects with the following structure:
  {
    "id": "string (unique)",
    "category": "${category}",
    "content": "string (the question or image URL)",
    "answer": "string (the correct answer)",
    "points": number (1-3 based on difficulty)
  }
  Language: Arabic.
  Ensure the questions are fun and relevant to Egyptian culture if applicable.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const questions: Question[] = JSON.parse(text);
    return questions;
  } catch (error) {
    console.error("Error generating questions:", error);
    return [];
  }
}
