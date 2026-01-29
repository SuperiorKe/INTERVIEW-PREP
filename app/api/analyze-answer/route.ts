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
 *     techStack: string[],
 *     targetRole?: string
 *   }
 * }
 * 
 * Response:
 * {
 *   feedback: {
 *     whatWorked: string[],
 *     whatToImprove: string[],
 *     reframedExample?: string,
 *     benchmark?: {
 *       comparison: string,
 *       whatSuccessfulCandidatesInclude: string[],
 *       redFlags: string[],
 *       levelAssessment: {
 *         demonstratedLevel: string,
 *         targetLevel: string,
 *         gap: string
 *       }
 *     }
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

    const { experienceYears, techStack, targetRole } = background;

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

    // Build the prompt template - FAANG interviewer with benchmarking
    const targetRoleText = targetRole ? `- Target role: ${targetRole}` : "";
    const prompt = `You are a senior technical interviewer at a FAANG company with 10+ years of experience.

Question: ${question}
Answer: ${answer}

Background:
- Experience: ${experienceYears}
- Tech stack: ${techStackString}
${targetRoleText}

Provide comprehensive feedback AND benchmarking analysis.

Return JSON with this EXACT structure:
{
  "whatWorked": ["point 1", "point 2"],
  "whatToImprove": ["suggestion 1", "suggestion 2"],
  "reframedExample": "optional improved version",
  "benchmark": {
    "comparison": "How this compares to junior (1-2yr) vs mid-level (3-5yr) vs senior (5+yr) candidates. Be specific about what distinguishes each level.",
    "whatSuccessfulCandidatesInclude": [
      "Specific element 1 that strong candidates at target level include",
      "Specific element 2",
      "Specific element 3"
    ],
    "redFlags": [
      "Red flag 1 you notice (e.g., lack of metrics, too technical, no business impact)",
      "Red flag 2"
    ],
    "levelAssessment": {
      "demonstratedLevel": "Junior/Mid-level/Senior based on this answer",
      "targetLevel": "${experienceYears}",
      "gap": "Specific actions to reach target level"
    }
  }
}

RULES FOR FEEDBACK:
- First whatWorked bullet MUST validate: "Solid start" or similar
- Max 4 bullets for whatWorked
- Max 4 bullets for whatToImprove  
- Each bullet: 8-12 words max
- reframedExample only if answer needs significant work

RULES FOR BENCHMARKING:
- comparison: 2-3 sentences explaining level differences
- whatSuccessfulCandidatesInclude: 3 specific, actionable items
- redFlags: 2-3 concrete issues interviewers notice
- Be direct and calibrating - self-taught devs need this

Return ONLY valid JSON, no markdown, no code blocks.`;

    // Call Gemini API with timeout
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    
    console.log("Calling Gemini API to analyze answer...");
    const result = await withTimeout(model.generateContent(prompt), API_TIMEOUT_MS);
    const responseText = result.response.text();
    
    console.log("Gemini raw response:", responseText);

    // Parse the response - Gemini might wrap JSON in markdown code fences
    let feedbackData: {
      whatWorked: string[];
      whatToImprove: string[];
      reframedExample?: string;
      benchmark?: {
        comparison: string;
        whatSuccessfulCandidatesInclude: string[];
        redFlags: string[];
        levelAssessment: {
          demonstratedLevel: string;
          targetLevel: string;
          gap: string;
        };
      };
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
      
      // Validate benchmark if present
      if (feedbackData.benchmark !== undefined) {
        if (typeof feedbackData.benchmark !== "object" || feedbackData.benchmark === null) {
          throw new Error("benchmark must be an object if provided");
        }
        
        const { comparison, whatSuccessfulCandidatesInclude, redFlags, levelAssessment } = feedbackData.benchmark;
        
        if (typeof comparison !== "string") {
          throw new Error("benchmark.comparison must be a string");
        }
        
        if (!Array.isArray(whatSuccessfulCandidatesInclude) || 
            !whatSuccessfulCandidatesInclude.every((item) => typeof item === "string")) {
          throw new Error("benchmark.whatSuccessfulCandidatesInclude must be an array of strings");
        }
        
        if (!Array.isArray(redFlags) || 
            !redFlags.every((item) => typeof item === "string")) {
          throw new Error("benchmark.redFlags must be an array of strings");
        }
        
        if (!levelAssessment || typeof levelAssessment !== "object") {
          throw new Error("benchmark.levelAssessment must be an object");
        }
        
        if (typeof levelAssessment.demonstratedLevel !== "string" ||
            typeof levelAssessment.targetLevel !== "string" ||
            typeof levelAssessment.gap !== "string") {
          throw new Error("levelAssessment fields must be strings");
        }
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
        error: "Failed to analyze answer. Your progress is saved. Please try again.",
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

