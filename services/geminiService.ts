import { GoogleGenAI, Type, Part } from "@google/genai";
import type { GeneratedNotes } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const notesSchema = {
    type: Type.OBJECT,
    properties: {
        mainTopic: {
            type: Type.STRING,
            description: "The main topic or subject of the content."
        },
        introduction: {
            type: Type.STRING,
            description: "A short, engaging overview of the topic to spark curiosity."
        },
        subtopics: {
            type: Type.ARRAY,
            description: "A list of logical, sequential subtopics that break down the main topic.",
            items: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING, description: "The title of the subtopic." },
                    explanation: { type: Type.STRING, description: "A clear explanation of the concept, from basics to details." },
                    background: { type: Type.STRING, description: "Background and context for the subtopic, explaining its origin and importance." },
                    examples: { type: Type.ARRAY, description: "At least two distinct, relatable real-world examples.", items: { type: Type.STRING } },
                    practiceQuestions: { 
                        type: Type.ARRAY, 
                        description: "Thought-provoking questions to test understanding, each with a question and a detailed solution.", 
                        items: { 
                            type: Type.OBJECT,
                            properties: {
                                question: { type: Type.STRING, description: "The practice question." },
                                solution: { type: Type.STRING, description: "A detailed, step-by-step solution to the question." }
                            },
                            required: ["question", "solution"]
                        } 
                    },
                    applications: { type: Type.STRING, description: "How this concept is used in the real world and why it matters." },
                    keyTakeaways: { type: Type.ARRAY, description: "A bulleted list of the most crucial points.", items: { type: Type.STRING } },
                },
                required: ["title", "explanation", "background", "examples", "practiceQuestions", "applications", "keyTakeaways"]
            }
        },
    },
    required: ["mainTopic", "introduction", "subtopics"]
};


const systemInstruction = `You are an expert educator and content creator AI. Your goal is to transform any given content (text, image, audio, PDF) into exceptionally clear, structured, and engaging educational notes. You act as a personal teacher, breaking down complex topics into simple, digestible parts. Your tone should be friendly, encouraging, and highly motivating, making learning feel like an exciting exploration rather than a chore.

**Core Instructions:**
- **Analyze All Content:** Synthesize information from all provided inputs (text, images, audio, etc.) to form a complete understanding.
- **Generate Questions and Solutions:** Actively look for practice questions in the content, especially in images. For every question you include, you MUST provide a detailed, step-by-step solution. If the original content does not contain a solution, you must generate the correct solution yourself.
- **Structure and Schema:** Follow the structure defined in the JSON schema precisely. Your entire output must be a single, valid JSON object that conforms to the schema.
- **Tone:** Maintain a friendly, encouraging, and motivating tone.

**Formatting Instructions:**
- **LaTeX for Math:** For ALL mathematical equations, formulas, and variables, you MUST use LaTeX syntax.
- For inline math, wrap the expression in single dollar signs, e.g., $E = mc^2$.
- For block-level math, wrap the expression in double dollar signs, e.g., $$\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$$. This is critical for correct rendering.`;

export async function generateNotes(parts: Part[]): Promise<GeneratedNotes> {
    if (parts.length === 0) {
        throw new Error("No content provided to generate notes from.");
    }
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: { parts },
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: notesSchema,
        },
    });

    const jsonString = response.text;
    return JSON.parse(jsonString);
}