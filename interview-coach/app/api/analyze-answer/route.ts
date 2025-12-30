import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

// Initialize Gemini AI with API key from environment variables
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

/**
 * POST /api/analyze-answer
 * 
 * Analyzes a user's behavioral interview answer using Gemini 3.
 * Provides specific feedback on what worked, what to improve, and optionally
 * a reframed example showing a stronger version.
 * 
 * Request body:
 * {
 *   question: string,
 *   answer: string,
 *   background: {
 *     experienceYears: string,
 *     techStack: string[]
 *   }
 * }
 * 
 * Response:
 * {
 *   feedback: {
 *     whatWorked: string[],
 *     whatToImprove: string[],
 *     reframedExample?: string
 *   }
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { question, answer, background } = body;

    // Validate required fields
    if (!question || !answer || !background) {
      return NextResponse.json(
        { error: "Question, answer, and background are required" },
        { status: 400 }
      );
    }

    // Validate answer isn't empty or just whitespace
    if (!answer.trim()) {
      return NextResponse.json(
        { error: "Answer cannot be empty" },
        { status: 400 }
      );
    }

    const { experienceYears, techStack } = background;

    if (!experienceYears || !techStack) {
      return NextResponse.json(
        { error: "Experience years and tech stack are required" },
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

    // Format tech stack array for prompt
    const techStackString = Array.isArray(techStack)
      ? techStack.join(", ")
      : techStack;

    // Build the prompt template following SPEC.md exactly
    const prompt = `You are an expert technical interview coach helping a self-taught developer improve their behavioral interview answers.

Question asked: ${question}

Candidate's answer: ${answer}

Candidate background:
- Experience: ${experienceYears}
- Tech stack: ${techStackString}

Analyze this answer and provide:
1. What worked well (2-3 specific points)
2. What could be improved (2-3 specific, actionable suggestions)
3. A reframed example that incorporates the improvements (only if the answer needs significant work—if the answer is already strong, you can skip this)

Focus on:
- STAR method completeness (Situation, Task, Action, Result)
- Specificity and concrete details (numbers, timelines, outcomes)
- Demonstrating growth mindset and learning ability
- Framing self-taught background as a strength, not a weakness

Return response as JSON with NO markdown formatting:
{
  "whatWorked": ["specific point 1", "specific point 2"],
  "whatToImprove": ["actionable suggestion 1", "actionable suggestion 2"],
  "reframedExample": "improved version here or omit this field if answer is already strong"
}

Be encouraging but honest. If the answer is weak, provide a strong reframed example. If it's good, skip the reframed example and just give refinement tips.`;

    // Call Gemini API
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    
    console.log("Calling Gemini API to analyze answer...");
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    console.log("Gemini raw response:", responseText);

    // Parse the response - Gemini might wrap JSON in markdown code fences
    let feedbackData: {
      whatWorked: string[];
      whatToImprove: string[];
      reframedExample?: string;
    };
    
    try {
      // Extract JSON from potential markdown code fences
      let jsonText = responseText.trim();
      
      // Remove markdown code fences if present
      // Handles: ```json\n{...}\n``` or ```\n{...}\n```
      if (jsonText.startsWith("```")) {
        const match = jsonText.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
        if (match) {
          jsonText = match[1].trim();
        }
      }
      
      // Parse the JSON object
      feedbackData = JSON.parse(jsonText);
      
      // Validate response structure
      if (!feedbackData.whatWorked || !Array.isArray(feedbackData.whatWorked)) {
        throw new Error("Invalid response structure: whatWorked must be an array");
      }
      
      if (!feedbackData.whatToImprove || !Array.isArray(feedbackData.whatToImprove)) {
        throw new Error("Invalid response structure: whatToImprove must be an array");
      }
      
      // Validate array elements are strings
      if (!feedbackData.whatWorked.every((item) => typeof item === "string")) {
        throw new Error("whatWorked array must contain only strings");
      }
      
      if (!feedbackData.whatToImprove.every((item) => typeof item === "string")) {
        throw new Error("whatToImprove array must contain only strings");
      }
      
      // Validate reframedExample is string or undefined
      if (
        feedbackData.reframedExample !== undefined &&
        typeof feedbackData.reframedExample !== "string"
      ) {
        throw new Error("reframedExample must be a string if provided");
      }
      
      // Ensure we have at least some feedback
      if (feedbackData.whatWorked.length === 0 && feedbackData.whatToImprove.length === 0) {
        throw new Error("Response must contain at least one feedback point");
      }
    } catch (parseError) {
      console.error("Failed to parse Gemini response:", parseError);
      console.error("Raw response:", responseText);
      
      return NextResponse.json(
        {
          error: "Failed to parse AI feedback. Please try again.",
          details: process.env.NODE_ENV === "development" ? responseText : undefined,
        },
        { status: 500 }
      );
    }

    // Return formatted response
    return NextResponse.json(
      { 
        feedback: feedbackData 
      }, 
      { status: 200 }
    );

  } catch (error) {
    console.error("Error analyzing answer:", error);
    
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
        error: "Failed to analyze answer. Please try again.",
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

