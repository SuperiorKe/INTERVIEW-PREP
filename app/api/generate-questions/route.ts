import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

// Initialize Gemini AI with API key from environment variables
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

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

    // Build the prompt template following SPEC.md exactly
    const prompt = `You are an experienced technical interviewer conducting a behavioral interview for a self-taught developer.

Candidate background:
- Experience: ${experienceYears}
- Tech stack: ${techStackString}
- Target role: ${targetRole}
- Interview concern: ${biggestFear}

Generate exactly 3 behavioral interview questions that:
1. Are specific to their self-taught background and tech stack
2. Address common concerns for developers at their experience level
3. Can be answered using the STAR method (Situation, Task, Action, Result)
4. Are realistic questions they'd face at companies hiring for ${targetRole}

Return ONLY a JSON array of 3 questions, no other text:
[
  "Question 1 text here",
  "Question 2 text here",
  "Question 3 text here"
]`;

    // Call Gemini API
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    
    console.log("Calling Gemini API to generate questions...");
    const result = await model.generateContent(prompt);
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
        error: "Failed to generate questions. Please try again.",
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

