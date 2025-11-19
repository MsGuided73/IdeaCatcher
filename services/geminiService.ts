import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert blob to base64
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:audio/wav;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const transcribeAndTagAudio = async (audioBlob: Blob): Promise<{ title: string; transcript: string; tags: string[]; category: string }> => {
  const base64Audio = await blobToBase64(audioBlob);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: audioBlob.type || 'audio/webm',
            data: base64Audio
          }
        },
        {
          text: `Transcribe this audio memo accurately. 
          Then, based on the content, generate a short catchy title (max 5 words), 
          a category (e.g., Tech, Business, Art, Personal, Health), 
          and a list of 3-5 relevant tags.`
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          transcript: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          category: { type: Type.STRING }
        },
        required: ["title", "transcript", "tags", "category"]
      }
    }
  });

  if (!response.text) throw new Error("No response from Gemini");
  return JSON.parse(response.text);
};

export const analyzeIdeaDeeply = async (transcript: string, currentCategory: string): Promise<AnalysisData> => {
  const prompt = `
    Analyze the following business or creative idea:
    "${transcript}"
    
    Context Category: ${currentCategory}

    Provide a strict JSON output containing:
    1. A one-sentence summary.
    2. Feasibility Score (0-100).
    3. Market Potential description.
    4. SWOT Analysis (Strengths, Weaknesses, Opportunities, Threats as arrays of strings).
    5. Recommendation (PURSUE, PIVOT, or DISCARD).
    6. Next Steps (3 actionable bullet points).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash', // Using flash for speed, Pro would be better for deep reasoning
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          feasibilityScore: { type: Type.NUMBER },
          marketPotential: { type: Type.STRING },
          swot: {
            type: Type.OBJECT,
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
              threats: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          },
          recommendation: { type: Type.STRING, enum: ["PURSUE", "PIVOT", "DISCARD"] },
          nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });

  if (!response.text) throw new Error("No analysis returned");
  return JSON.parse(response.text);
};

export const generateCompetitiveAnalysisReport = async (userPrompt: string): Promise<string> => {
    // Using the thinking model for complex research task simulation
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash', // Using flash for speed in this demo context
        contents: userPrompt,
        config: {
            // We don't enforce JSON here because the user asked for a report format (tables, etc)
            // Markdown is better for reports
        }
    });
    
    return response.text || "Unable to generate report.";
}

export const improveResearchPrompt = async (originalPrompt: string): Promise<string> => {
  const prompt = `
    Act as an expert Market Research Prompt Engineer. 
    Rewrite the following user request to be a highly effective, structured, and professional prompt for an AI Analyst.
    
    User's original request: 
    "${originalPrompt}"

    The goal is to get a comprehensive Competitive Analysis Report. 
    Ensure the new prompt asks for:
    1. Specific competitors (direct and indirect).
    2. Feature comparison tables.
    3. Pricing models.
    4. SWOT analysis.
    5. Market gaps.
    
    Return ONLY the rewritten prompt text. Do not include conversational filler.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
  });

  return response.text || originalPrompt;
};

export const suggestActionPlan = async (title: string, transcript: string, analysisSummary?: string): Promise<string[]> => {
  const prompt = `
    Generate a checklist of 4-6 distinct, actionable tasks to move this idea forward.
    Idea: ${title}
    Details: ${transcript}
    Analysis context: ${analysisSummary || 'N/A'}
    
    Return strictly a JSON array of strings.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  if (!response.text) return [];
  return JSON.parse(response.text);
};

export const suggestSubTasks = async (task: string, ideaContext: string): Promise<string[]> => {
  const prompt = `
    For the project idea "${ideaContext}", break down the specific task "${task}" into 3-4 concrete sub-steps.
    Return strictly a JSON array of strings.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  if (!response.text) return [];
  return JSON.parse(response.text);
};