import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

// Initialize Gemini AI with API key from environment variables
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Timeout constant - 25 seconds (Vercel has 30s limit for serverless functions)
const API_TIMEOUT_MS = 25000;

/**
 * Wraps a promise with a timeout. If the promise doesn't resolve within
 * the specified time, it rejects with a TIMEOUT error.
 */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("TIMEOUT")), ms);
  });
  return Promise.race([promise, timeout]);
}

/**
 * POST /api/generate-questions
 * 
 * Generates 3 personalized behavioral interview questions using Gemini 3.
 * 
 * Request body:
 * {
 *   background: {
 *     experienceYears: string,
 *     techStack: string[],
 *     targetRole: string,
 *     biggestFear: string
 *   }
 * }
 * 
 * Response:
 * {
 *   questions: [
 *     { id: 1, text: "Question 1..." },
 *     { id: 2, text: "Question 2..." },
 *     { id: 3, text: "Question 3..." }
 *   ]
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { background } = body;

    // Validate required fields
    if (!background) {
      return NextResponse.json(
        { error: "Background information is required" },
        { status: 400 }
      );
    }

    const { experienceYears, techStack, targetRole, biggestFear } = background;

    if (!experienceYears || !techStack || !targetRole || !biggestFear) {
      return NextResponse.json(
        { error: "All background fields are required" },
        { status: 400 }
      );
    }

    // Check if API key is configured
    if (!process.env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is not configured");
      return NextResponse.json(
        { error: "API configuration error. Please contact support." },
        { status: 500 }
      );
    }

    // Format tech stack array for prompt (e.g., ["React", "Node.js"] → "React, Node.js")
    const techStackString = Array.isArray(techStack)
      ? techStack.join(", ")
      : techStack;

    // Build the prompt template - conversational tone
    const prompt = `You are helping a self-taught developer practice for interviews. Ask like a friendly hiring manager, not a formal interviewer.

Their background:
- Experience: ${experienceYears}
- Tech stack: ${techStackString}
- Target role: ${targetRole}
- Worried about: ${biggestFear}

Generate exactly 3 questions that:
1. Sound conversational, not like a test
2. Treat freelance, personal projects, and informal work as valid experience
3. Are short (under 25 words each)
4. Can be answered with a real story (STAR format works)

GOOD tone: "When did you pick up a new tech quickly for a project—paid or personal?"
BAD tone: "Tell me about a time you had to learn a new technology under a tight deadline."

Return ONLY a JSON array of 3 questions:
[
  "Question 1",
  "Question 2",
  "Question 3"
]`;

    // Call Gemini API with timeout
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    
    console.log("Calling Gemini API to generate questions...");
    const result = await withTimeout(model.generateContent(prompt), API_TIMEOUT_MS);
    const responseText = result.response.text();
    
    console.log("Gemini raw response:", responseText);

    // Parse the response - Gemini might wrap JSON in markdown code fences
    let questionsArray: string[];
    
    try {
      // Extract JSON from potential markdown code fences
      // Example: ```json\n["Q1", "Q2", "Q3"]\n``` → ["Q1", "Q2", "Q3"]
      let jsonText = responseText.trim();
      
      // Remove markdown code fences if present
      if (jsonText.startsWith("```")) {
        // Match ```json or ``` followed by content and closing ```
        const match = jsonText.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
        if (match) {
          jsonText = match[1].trim();
        }
      }
      
      // Parse the JSON array
      questionsArray = JSON.parse(jsonText);
      
      // Validate it's an array with 3 questions
      if (!Array.isArray(questionsArray)) {
        throw new Error("Response is not an array");
      }
      
      if (questionsArray.length !== 3) {
        console.warn(`Expected 3 questions, got ${questionsArray.length}`);
      }
      
      // Validate all elements are strings
      if (!questionsArray.every((q) => typeof q === "string")) {
        throw new Error("Questions array contains non-string elements");
      }
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", parseError);
      console.error("Raw response:", responseText);
      
      return NextResponse.json(
        {
          error: "Failed to parse AI response. Please try again.",
          details: process.env.NODE_ENV === "development" ? responseText : undefined,
        },
        { status: 500 }
      );
    }

    // Format questions with IDs as per SPEC.md
    const questions = questionsArray.map((text, index) => ({
      id: index + 1,
      text: text.trim(),
    }));

    // Return formatted response
    return NextResponse.json({ questions }, { status: 200 });

  } catch (error) {
    console.error("Error generating questions:", error);
    
    // Provide helpful error messages based on error type
    if (error instanceof Error) {
      // Handle timeout error
      if (error.message === "TIMEOUT") {
        return NextResponse.json(
          { 
            error: "Request timed out. Your progress is saved. Please try again.",
            isTimeout: true 
          },
          { status: 504 }
        );
      }
      
      // Handle network errors
      if (error.message.includes("fetch") || 
          error.message.includes("network") || 
          error.message.includes("ECONNREFUSED") ||
          error.message.includes("ENOTFOUND")) {
        return NextResponse.json(
          { 
            error: "Network error. Your progress is saved. Please try again.",
            isNetworkError: true 
          },
          { status: 503 }
        );
      }
      
      // Handle specific Gemini API errors
      if (error.message.includes("API key")) {
        return NextResponse.json(
          { error: "Invalid API key configuration" },
          { status: 500 }
        );
      }
      
      if (error.message.includes("quota") || error.message.includes("rate limit")) {
        return NextResponse.json(
          { error: "Too many requests. Please wait a moment and try again." },
          { status: 429 }
        );
      }
    }
    
    // Generic error response
    return NextResponse.json(
      {
        error: "Failed to generate questions. Your progress is saved. Please try again.",
        details: process.env.NODE_ENV === "development" ? String(error) : undefined,
      },
      { status: 500 }
    );
  }
}

// Reject non-POST requests
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST." },
    { status: 405 }
  );
}

