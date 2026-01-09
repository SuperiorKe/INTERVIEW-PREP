"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

// Type definitions matching SPEC.md
interface Background {
  experienceYears: string;
  techStack: string[];
  targetRole: string;
  biggestFear: string;
}

interface Question {
  id: number;
  text: string;
  userAnswer: string;
  feedback: {
    whatWorked: string[];
    whatHurt: string[];
    oneFix: string;
  } | null;
  answeredAt?: number;
}

interface InterviewSession {
  sessionId: string;
  createdAt: number;
  background: Background;
  questions: Question[];
  currentQuestionIndex: number;
  completedAt?: number;
}

export default function InterviewSummary() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load session from localStorage
  useEffect(() => {
    try {
      const sessionKey = `interview_session_${sessionId}`;
      const storedSession = localStorage.getItem(sessionKey);

      if (!storedSession) {
        console.error("Session not found");
        router.push("/interview/new");
        return;
      }

      const parsedSession: InterviewSession = JSON.parse(storedSession);

      // Validate session has questions
      if (!parsedSession.questions || parsedSession.questions.length === 0) {
        console.error("No questions in session");
        router.push("/interview/new");
        return;
      }

      // Mark session as completed if not already
      if (!parsedSession.completedAt) {
        parsedSession.completedAt = Date.now();
        localStorage.setItem(sessionKey, JSON.stringify(parsedSession));
      }

      setSession(parsedSession);
      setIsLoading(false);
    } catch (error) {
      console.error("Error loading session:", error);
      router.push("/interview/new");
    }
  }, [sessionId, router]);

  // Helper function to truncate answer text
  function truncateAnswer(answer: string, maxLength: number = 150): string {
    if (answer.length <= maxLength) return answer;
    return answer.slice(0, maxLength) + "...";
  }

  // Helper function to get key takeaway from feedback
  function getKeyTakeaway(question: Question): string {
    if (!question.feedback) {
      return "No feedback available";
    }

    // Use the oneFix as the key takeaway
    if (question.feedback.oneFix) {
      return question.feedback.oneFix;
    }

    // Fallback to first "what hurt" point if no oneFix
    if (question.feedback.whatHurt && question.feedback.whatHurt.length > 0) {
      return question.feedback.whatHurt[0];
    }

    // Fallback to first "what worked" point if no improvements
    if (question.feedback.whatWorked && question.feedback.whatWorked.length > 0) {
      return question.feedback.whatWorked[0];
    }

    return "Complete your answer to see feedback";
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />
        <div className="relative z-10">
          <div className="mb-6 flex justify-center">
            <svg
              className="h-12 w-12 animate-spin text-[#0071e3]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return null; // Router will redirect
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />

      <main className="relative z-10 w-full max-w-4xl px-6 py-12 sm:px-8">
        {/* Celebration Header */}
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-5xl font-semibold text-[#f5f5f7] sm:text-6xl">
            🎉 Interview Complete!
          </h1>
          <p className="text-xl text-[#86868b] sm:text-2xl">
            You answered {session.questions.length} behavioral questions.
          </p>
          <p className="mt-2 text-lg text-[#86868b]">
            Here&apos;s your feedback summary:
          </p>
        </div>

        {/* Questions Summary */}
        <div className="mb-12 space-y-8">
          {session.questions.map((question, index) => (
            <div
              key={question.id}
              className="rounded-2xl border border-[#424245] bg-[#1d1d1f] p-6 sm:p-8"
            >
              {/* Question number and text */}
              <div className="mb-4">
                <p className="mb-2 text-sm font-medium text-[#86868b]">
                  Question {index + 1}
                </p>
                <h2 className="text-xl font-semibold leading-relaxed text-[#f5f5f7] sm:text-2xl">
                  {question.text}
                </h2>
              </div>

              {/* User's answer (truncated) */}
              <div className="mb-4 rounded-xl bg-[#0a0a0a] p-4">
                <p className="mb-1 text-sm font-medium text-[#86868b]">
                  Your Answer:
                </p>
                <p className="text-base leading-relaxed text-[#f5f5f7]">
                  {truncateAnswer(question.userAnswer)}
                </p>
              </div>

              {/* Key takeaway */}
              <div className="rounded-xl border border-[#0071e3] bg-[#0a0a0a] p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-lg">💡</span>
                  <p className="text-sm font-semibold text-[#0071e3]">
                    Key Takeaway:
                  </p>
                </div>
                <p className="text-base leading-relaxed text-[#f5f5f7]">
                  {getKeyTakeaway(question)}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Divider */}
        <div className="mb-12 border-t border-[#424245]"></div>

        {/* Action Buttons */}
        <div className="space-y-4">
          {/* Primary CTA */}
          <button
            onClick={() => router.push("/interview/new")}
            className="w-full rounded-full bg-[#0071e3] px-8 py-5 text-lg font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(0,113,227,0.4)]"
          >
            Start New Interview
          </button>

          {/* Secondary action - Back to review */}
          <button
            onClick={() => router.push(`/interview/${sessionId}`)}
            className="w-full rounded-full border border-[#424245] bg-transparent px-8 py-4 text-lg font-medium text-[#f5f5f7] transition-all duration-200 hover:border-[#86868b] hover:bg-[#1d1d1f]"
          >
            Review Your Answers
          </button>
        </div>

        {/* Session metadata (optional debug info - can remove in production) */}
        {process.env.NODE_ENV === "development" && (
          <div className="mt-8 rounded-xl border border-[#424245] bg-[#0a0a0a] p-4 text-xs text-[#86868b]">
            <p>Session ID: {session.sessionId}</p>
            <p>
              Completed:{" "}
              {session.completedAt
                ? new Date(session.completedAt).toLocaleString()
                : "Not completed"}
            </p>
            <p>Target Role: {session.background.targetRole}</p>
            <p>Tech Stack: {session.background.techStack.join(", ")}</p>
          </div>
        )}
        {/* Feedback Section */}
        <div className="mt-12 rounded-2xl border-2 border-[#0071e3] bg-gradient-to-r from-[#1d1d1f] to-[#0a0a0a] p-8 shadow-2xl">
          <h3 className="mb-2 text-2xl font-bold text-[#f5f5f7]">
            🙏 Quick favor?
          </h3>
          <p className="mb-6 text-[#86868b]">
            I&apos;m building this in public and your feedback would mean everything. It takes 30 seconds:
          </p>
          
          <div className="flex flex-col gap-3 sm:flex-row">
            <a 
              href="https://forms.gle/Xfze3uiuJYDyoysLA" 
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl bg-[#0071e3] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#0077ed]"
            >
              📝 Give Feedback (30 sec)
            </a>
            
            <button 
              onClick={() => {
                const text = encodeURIComponent("Just tried this AI interview coach for self-taught devs. It actually gave me specific feedback (not generic fluff). Worth checking out:");
                const url = encodeURIComponent("https://interview-prep-self-nu.vercel.app/");
                window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
              }}
              className="inline-flex items-center justify-center rounded-xl border border-[#424245] bg-transparent px-6 py-3 font-semibold text-[#f5f5f7] transition-colors hover:bg-[#1d1d1f]"
            >
              🐦 Share on X
            </button>
          </div>
          
          <p className="mt-6 text-sm text-[#86868b]">
            Built by a self-taught developer who bombed too many behavioral interviews. Making sure you don&apos;t. 💪
          </p>
        </div>
      </main>
    </div>
  );
}
