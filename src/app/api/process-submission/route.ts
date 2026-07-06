import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || "dummy_key_replace_me";
const genAI = new GoogleGenerativeAI(apiKey);

export async function POST(req: NextRequest) {
  try {
    const { description, imageBase64, audioBase64 } = await req.json();

    if (!description && !imageBase64 && !audioBase64) {
      return NextResponse.json({ error: "No input provided" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    const prompt = `
      You are an AI analyzing citizen feedback for a Constituency Demand Intelligence Platform.
      Analyze the provided input (which may be text, image, or audio transcript) and return a JSON object with the following schema:
      {
        "translated_text": "English translation of the complaint/need",
        "category": "One of: Education, Health, Roads, Water, Sanitation, Electricity, Livelihood, Other",
        "urgency_score": "1 to 10 scale (10 is critical/life-threatening)",
        "entities": {
          "locations": ["List of extracted places or wards"],
          "facilities": ["List of schools, hospitals, etc. mentioned"],
          "metrics": ["Any numbers mentioned, e.g., '500 students', '5 km'"]
        },
        "root_cause_tags": ["List of underlying issues, e.g., 'Poor Connectivity', 'Staff Shortage'"]
      }

      Return ONLY valid JSON. Do not include markdown code block syntax.
    `;

    const parts: any[] = [{ text: prompt }];
    
    if (description) {
      parts.push({ text: `Citizen Input: ${description}` });
    }
    
    if (imageBase64) {
      // imageBase64 is expected to be a raw base64 string (without the data:image/jpeg;base64, prefix)
      parts.push({ inlineData: { data: imageBase64.split(",")[1] || imageBase64, mimeType: "image/jpeg" } });
    }
    
    if (audioBase64) {
      // audioBase64 is expected to be a raw base64 string
      parts.push({ inlineData: { data: audioBase64.split(",")[1] || audioBase64, mimeType: "audio/webm" } });
    }

    const result = await model.generateContent(parts);
    const response = await result.response;
    const text = response.text();

    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const data = JSON.parse(jsonStr);

    return NextResponse.json({ success: true, analysis: data }, { status: 200 });
  } catch (error: any) {
    console.error("AI Processing Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
