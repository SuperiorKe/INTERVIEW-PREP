"use client";

import { useState, useEffect, ChangeEvent, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePostHog } from "posthog-js/react";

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

export default function InterviewSession() {
  const params = useParams();
  const router = useRouter();
  const posthog = usePostHog();
  const sessionId = params.sessionId as string;

  // State management
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const maxAnswerLength = 500;

  // Load session and generate questions if needed
  useEffect(() => {
    async function loadSession() {
      try {
        // Load session from localStorage
        const sessionKey = `interview_session_${sessionId}`;
        const storedSession = localStorage.getItem(sessionKey);

        if (!storedSession) {
          setError("Session not found. Please start a new interview.");
          setIsLoadingQuestions(false);
          return;
        }

        const parsedSession: InterviewSession = JSON.parse(storedSession);
        setSession(parsedSession);

        // If questions don't exist yet, generate them
        if (!parsedSession.questions || parsedSession.questions.length === 0) {
          await generateQuestions(parsedSession);
        } else {
          // Load existing answer if user is revisiting this question
          const currentQuestion =
            parsedSession.questions[parsedSession.currentQuestionIndex];
          if (currentQuestion && currentQuestion.userAnswer) {
            setCurrentAnswer(currentQuestion.userAnswer);
            // If question was already answered, show feedback placeholder
            if (currentQuestion.answeredAt) {
              setShowFeedback(true);
            }
          }
          
          // Track question viewed
          posthog?.capture("question_viewed", {
            session_id: sessionId,
            question_number: parsedSession.currentQuestionIndex + 1,
            question_text: currentQuestion?.text || "",
          });
          
          setIsLoadingQuestions(false);
        }
      } catch (err) {
        console.error("Error loading session:", err);
        setError("Failed to load interview session. Please try again.");
        setIsLoadingQuestions(false);
      }
    }

    loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, posthog]);

  // Generate questions using Gemini API
  async function generateQuestions(sessionData: InterviewSession) {
    try {
      setIsLoadingQuestions(true);
      setError(null);

      const response = await fetch("/api/generate-questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          background: sessionData.background,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate questions");
      }

      const data = await response.json();

      // Format questions to match our data structure
      const formattedQuestions: Question[] = data.questions.map(
        (q: { id: number; text: string }) => ({
          id: q.id,
          text: q.text,
          userAnswer: "",
          feedback: null,
        })
      );

      // Update session with questions
      const updatedSession = {
        ...sessionData,
        questions: formattedQuestions,
      };

      // Save to localStorage
      const sessionKey = `interview_session_${sessionId}`;
      localStorage.setItem(sessionKey, JSON.stringify(updatedSession));

      setSession(updatedSession);
      
      // Track first question viewed
      posthog?.capture("question_viewed", {
        session_id: sessionId,
        question_number: 1,
        question_text: formattedQuestions[0]?.text || "",
      });
      
      setIsLoadingQuestions(false);
    } catch (err) {
      console.error("Error generating questions:", err);
      
      // Provide helpful error message with recovery guidance
      const errorMessage = err instanceof Error ? err.message : "";
      
      if (errorMessage.includes("timed out") || 
          errorMessage.includes("timeout") || 
          errorMessage.includes("Network") ||
          errorMessage.includes("network")) {
        setError("Connection issue. Please refresh the page to try again.");
      } else if (errorMessage) {
        setError(errorMessage);
      } else {
        setError("Failed to generate questions. Please refresh the page to try again.");
      }
      
      setIsLoadingQuestions(false);
    }
  }

  // Handle answer submission
  async function handleSubmitAnswer(e: FormEvent) {
    e.preventDefault();

    if (!session || !currentAnswer.trim()) return;

    try {
      setIsSubmitting(true);
      setError(null);

      const currentQuestion = session.questions[session.currentQuestionIndex];
      const answerTooShort = currentAnswer.trim().length < 40;
      const sessionKey = `interview_session_${sessionId}`;

      // Save progress IMMEDIATELY before making API call
      // This ensures the answer is saved even if the API call fails
      const progressQuestions = [...session.questions];
      progressQuestions[session.currentQuestionIndex] = {
        ...currentQuestion,
        userAnswer: currentAnswer,
      };
      const progressSession = { ...session, questions: progressQuestions };
      localStorage.setItem(sessionKey, JSON.stringify(progressSession));

      // Track answer submitted
      posthog?.capture("answer_submitted", {
        session_id: sessionId,
        question_number: session.currentQuestionIndex + 1,
        answer_length: currentAnswer.length,
      });

      let feedback = null;

      // Only call AI if answer is long enough
      if (!answerTooShort) {
        const response = await fetch("/api/analyze-answer", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: currentQuestion.text,
            answer: currentAnswer,
            background: {
              experienceYears: session.background.experienceYears,
              techStack: session.background.techStack,
              targetRole: session.background.targetRole,
            },
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to analyze answer");
        }

        const data = await response.json();
        feedback = data.feedback;
      }

      // Update question with user's answer and AI feedback (or null if too short)
      const updatedQuestions = [...session.questions];
      updatedQuestions[session.currentQuestionIndex] = {
        ...currentQuestion,
        userAnswer: currentAnswer,
        feedback: feedback,
        answeredAt: Date.now(),
      };

      // Update session with feedback (sessionKey already defined above)
      const updatedSession = {
        ...session,
        questions: updatedQuestions,
      };

      // Save completed answer with feedback to localStorage
      localStorage.setItem(sessionKey, JSON.stringify(updatedSession));

      setSession(updatedSession);
      setIsSubmitting(false);
      
      // Track feedback viewed (if feedback was generated)
      if (feedback) {
        posthog?.capture("feedback_viewed", {
          session_id: sessionId,
          question_number: session.currentQuestionIndex + 1,
        });
      }
      
      setShowFeedback(true);
    } catch (err) {
      console.error("Error submitting answer:", err);
      
      // Provide helpful error message with recovery guidance
      // Progress was already saved before the API call, so user won't lose work
      const errorMessage = err instanceof Error ? err.message : "";
      
      if (errorMessage.includes("timed out") || 
          errorMessage.includes("timeout") || 
          errorMessage.includes("Network") ||
          errorMessage.includes("network")) {
        setError("Connection issue. Your answer is saved. Please try submitting again.");
      } else if (errorMessage) {
        setError(errorMessage);
      } else {
        setError("Failed to submit answer. Your answer is saved. Please try again.");
      }
      
      setIsSubmitting(false);
    }
  }

  // Navigate to next question
  function handleNextQuestion() {
    if (!session) return;

    const nextIndex = session.currentQuestionIndex + 1;

    // Update currentQuestionIndex in session
    const updatedSession = {
      ...session,
      currentQuestionIndex: nextIndex,
    };

    // Save to localStorage
    const sessionKey = `interview_session_${sessionId}`;
    localStorage.setItem(sessionKey, JSON.stringify(updatedSession));

    // Reset state for next question
    setCurrentAnswer("");
    setShowFeedback(false);
    setSession(updatedSession);

    // Load existing answer if this question was already answered
    if (
      updatedSession.questions[nextIndex] &&
      updatedSession.questions[nextIndex].userAnswer
    ) {
      setCurrentAnswer(updatedSession.questions[nextIndex].userAnswer);
      setShowFeedback(true);
    }
    
    // Track next question viewed
    posthog?.capture("question_viewed", {
      session_id: sessionId,
      question_number: nextIndex + 1,
      question_text: updatedSession.questions[nextIndex]?.text || "",
    });
  }

  // Navigate to summary
  function handleViewSummary() {
    // Track interview completion
    posthog?.capture("interview_completed", {
      session_id: sessionId,
      total_questions: session?.questions.length || 3,
    });
    
    router.push(`/interview/${sessionId}/summary`);
  }

  // Loading state
  if (isLoadingQuestions) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />
        <div className="relative z-10 text-center">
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
          <h2 className="text-2xl font-semibold text-[#f5f5f7]">
            Generating Your Questions...
          </h2>
          <p className="mt-3 text-lg text-[#86868b]">
            Creating personalized questions based on your background
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !session) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />
        <div className="relative z-10 max-w-md px-6 text-center">
          <h2 className="mb-4 text-2xl font-semibold text-[#f5f5f7]">
            Something Went Wrong
          </h2>
          <p className="mb-8 text-lg text-[#86868b]">
            {error || "Failed to load interview session."}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            {session && (
              <button
                onClick={() => {
                  setError(null);
                  setIsLoadingQuestions(true);
                  // Retry question generation or just reload session state
                  if (!session.questions || session.questions.length === 0) {
                     generateQuestions(session);
                  } else {
                     window.location.reload();
                  }
                }}
                className="rounded-full bg-[#0071e3] px-8 py-4 text-lg font-medium text-white transition-all duration-200 hover:scale-105 hover:shadow-[0_0_40px_rgba(0,113,227,0.4)]"
              >
                Try Again
              </button>
            )}
            <button
              onClick={() => router.push("/interview/new")}
              className="rounded-full border border-[#424245] bg-transparent px-8 py-4 text-lg font-medium text-[#f5f5f7] transition-all duration-200 hover:bg-[#1d1d1f]"
            >
              Start New Interview
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = session.questions[session.currentQuestionIndex];
  const isLastQuestion = session.currentQuestionIndex === session.questions.length - 1;
  const questionNumber = session.currentQuestionIndex + 1;
  const totalQuestions = session.questions.length;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />

      <main className="relative z-10 w-full max-w-3xl px-6 py-12 sm:px-8">
        {/* Progress indicator */}
        <div className="mb-8 text-center">
          <p className="text-lg font-medium text-[#86868b]">
            Question {questionNumber} of {totalQuestions}
          </p>
        </div>

        {!showFeedback ? (
          /* Question and Answer Form */
          <div className="rounded-2xl border border-[#424245] bg-[#1d1d1f] p-8 sm:p-10">
            {/* Anxiety normalization - first question only */}
            {questionNumber === 1 && (
              <p className="mb-6 text-base text-[#86868b]">
                Most people freeze on the first question. That&apos;s normal. Just write what comes to mind.
              </p>
            )}

            {/* Intent section - clear expectations upfront */}
            <div className="mb-6 rounded-xl border border-[#424245] bg-[#0a0a0a] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <span className="text-lg">📍</span>
                  <div>
                    <p className="text-xs font-medium text-[#86868b]">Target</p>
                    <p className="text-sm text-[#f5f5f7]">Mid-level roles (3-5 years)</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-lg">📏</span>
                  <div>
                    <p className="text-xs font-medium text-[#86868b]">Length</p>
                    <p className="text-sm text-[#f5f5f7]">150-250 words</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-lg">🎯</span>
                  <div>
                    <p className="text-xs font-medium text-[#86868b]">Goal</p>
                    <p className="text-sm text-[#f5f5f7]">Specific situation + your action + measurable result</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-lg">⏱️</span>
                  <div>
                    <p className="text-xs font-medium text-[#86868b]">Time</p>
                    <p className="text-sm text-[#f5f5f7]">3-5 minutes</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Question text */}
            <div className="mb-8">
              <h2 className="text-2xl font-semibold leading-relaxed text-[#f5f5f7] sm:text-3xl sm:leading-relaxed">
                {currentQuestion.text}
              </h2>
            </div>

            {/* Example answer structure - collapsible */}
            <details className="mt-4 mb-6 text-sm">
              <summary className="cursor-pointer text-[#0071e3] hover:text-[#4da3ff]">
                💡 See example answer structure
              </summary>
              <div className="mt-3 p-4 bg-[#0a0a0a] rounded-lg border border-[#424245]">
                <p className="mb-3 text-xs italic text-[#86868b]">
                  This shows structure only. Your real experience is always better.
                </p>
                <div className="space-y-3">
                  <div>
                    <p className="font-semibold text-[#f5f5f7] mb-1">Situation</p>
                    <p className="text-sm text-[#86868b]">
                      1–2 sentences of context. Where were you? What was happening?
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#f5f5f7] mb-1">Task</p>
                    <p className="text-sm text-[#86868b]">
                      What responsibility or problem were you personally accountable for?
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#f5f5f7] mb-1">Action</p>
                    <p className="text-sm text-[#86868b]">
                      What you decided to do. Be specific. Focus on your choices.
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#f5f5f7] mb-1">Result</p>
                    <p className="text-sm text-[#86868b]">
                      What changed? Outcomes, numbers, or lessons learned.
                    </p>
                  </div>
                </div>
              </div>
            </details>

            {/* Answer form */}
            <form onSubmit={handleSubmitAnswer}>
              <div className="mb-6">
                <label
                  htmlFor="answer"
                  className="mb-3 block text-lg font-medium text-[#f5f5f7]"
                >
                  Your Answer:
                </label>
                <textarea
                  id="answer"
                  value={currentAnswer}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                    setCurrentAnswer(e.target.value.slice(0, maxAnswerLength))
                  }
                  placeholder="Type your answer here using the STAR method (Situation, Task, Action, Result)..."
                  rows={8}
                  maxLength={maxAnswerLength}
                  className="w-full resize-none rounded-xl border border-[#424245] bg-[#0a0a0a] px-4 py-4 text-base text-[#f5f5f7] placeholder-[#86868b] transition-colors focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/50"
                  disabled={isSubmitting}
                  required
                />
                <p
                  className={`mt-2 text-right text-sm transition-colors ${
                    currentAnswer.length >= 480
                      ? "text-red-400 font-medium"
                      : "text-[#86868b]"
                  }`}
                >
                  {currentAnswer.length} / {maxAnswerLength} characters
                </p>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={!currentAnswer.trim() || isSubmitting}
                className="w-full rounded-full bg-[#0071e3] px-8 py-4 text-lg font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(0,113,227,0.4)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none"
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg
                      className="h-5 w-5 animate-spin"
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
                    Submitting Answer...
                  </span>
                ) : (
                  "Submit Answer"
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Feedback Placeholder */
          <div className="rounded-2xl border border-[#424245] bg-[#1d1d1f] p-8 sm:p-10">
            {/* Question reference */}
            <div className="mb-6">
              <p className="text-sm font-medium text-[#86868b]">
                Question {questionNumber}
              </p>
              <h3 className="mt-2 text-xl font-semibold text-[#f5f5f7]">
                {currentQuestion.text}
              </h3>
            </div>

            {/* Your answer */}
            <div className="mb-8 rounded-xl bg-[#0a0a0a] p-6">
              <p className="mb-2 text-sm font-medium text-[#86868b]">
                Your Answer:
              </p>
              <p className="text-base leading-relaxed text-[#f5f5f7]">
                {currentAnswer}
              </p>
            </div>

            {/* AI Feedback */}
            {currentQuestion.feedback ? (
              <div className="mb-8 space-y-6">
                {/* What Worked Well */}
                <div className="rounded-xl bg-[#0a0a0a] p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="text-2xl">✅</span>
                    <h4 className="text-lg font-semibold text-[#f5f5f7]">
                      What Worked Well
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {currentQuestion.feedback.whatWorked.map((point, index) => (
                      <li
                        key={index}
                        className="flex gap-3 text-base leading-relaxed text-[#f5f5f7]"
                      >
                        <span className="mt-1 text-[#86868b]">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What to Improve */}
                <div className="rounded-xl bg-[#0a0a0a] p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <span className="text-2xl">💡</span>
                    <h4 className="text-lg font-semibold text-[#f5f5f7]">
                      What to Improve
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {currentQuestion.feedback.whatToImprove.map((point, index) => (
                      <li
                        key={index}
                        className="flex gap-3 text-base leading-relaxed text-[#f5f5f7]"
                      >
                        <span className="mt-1 text-[#86868b]">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Reframed Example (if provided) */}
                {currentQuestion.feedback.reframedExample && (
                  <div className="rounded-xl border border-[#0071e3] bg-[#0a0a0a] p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <span className="text-2xl">📝</span>
                      <h4 className="text-lg font-semibold text-[#0071e3]">
                        Stronger Version
                      </h4>
                    </div>
                    <p className="text-base leading-relaxed text-[#f5f5f7]">
                      {currentQuestion.feedback.reframedExample}
                    </p>
                  </div>
                )}

                {/* Benchmarking Section */}
                {currentQuestion.feedback.benchmark && (
                  <div className="mt-6 space-y-4">
                    <div className="border-t border-[#424245] pt-6">
                      <h3 className="text-lg font-semibold text-[#0071e3] mb-3">
                        📊 How You Compare
                      </h3>
                      
                      {/* Comparison */}
                      <div className="bg-[#0a0a0a] rounded-lg p-4 mb-4 border border-[#424245]">
                        <p className="text-sm text-[#f5f5f7] leading-relaxed">
                          {currentQuestion.feedback.benchmark.comparison}
                        </p>
                      </div>

                      {/* What Successful Candidates Include */}
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-[#34c759] mb-2">
                          ✅ What successful candidates at your target level include:
                        </h4>
                        <ul className="space-y-2">
                          {currentQuestion.feedback.benchmark.whatSuccessfulCandidatesInclude.map((item, i) => (
                            <li key={i} className="text-sm text-[#f5f5f7] pl-4">
                              • {item}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Red Flags */}
                      {currentQuestion.feedback.benchmark.redFlags && currentQuestion.feedback.benchmark.redFlags.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-[#ff3b30] mb-2">
                            🚩 Common red flags interviewers notice:
                          </h4>
                          <ul className="space-y-2">
                            {currentQuestion.feedback.benchmark.redFlags.map((flag, i) => (
                              <li key={i} className="text-sm text-[#f5f5f7] pl-4">
                                • {flag}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Level Assessment */}
                      <div className="bg-gradient-to-r from-[#0071e3]/20 to-[#5856d6]/20 rounded-lg p-4 border border-[#424245]">
                        <h4 className="text-sm font-semibold text-[#5856d6] mb-2">
                          🎯 Level Assessment
                        </h4>
                        <div className="space-y-1 text-sm text-[#f5f5f7]">
                          <p><span className="text-[#86868b]">Your answer demonstrates:</span> {currentQuestion.feedback.benchmark.levelAssessment.demonstratedLevel}</p>
                          <p><span className="text-[#86868b]">Target level:</span> {currentQuestion.feedback.benchmark.levelAssessment.targetLevel}</p>
                          <p className="pt-2 text-[#ffd60a]">{currentQuestion.feedback.benchmark.levelAssessment.gap}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : currentQuestion.userAnswer && currentQuestion.userAnswer.length < 40 ? (
              /* Answer too short - neutral message */
              <div className="mb-8 rounded-xl bg-[#0a0a0a] p-6">
                <p className="text-base leading-relaxed text-[#86868b]">
                  Write a bit more so I can give you meaningful feedback. Even a rough answer is fine.
                </p>
              </div>
            ) : (
              /* Loading feedback placeholder */
              <div className="mb-8 rounded-xl border border-[#424245] bg-[#0a0a0a] p-6">
                <p className="text-center text-lg text-[#86868b]">
                  Analyzing your answer...
                </p>
              </div>
            )}

            {/* Navigation button */}
            {isLastQuestion ? (
              <button
                onClick={handleViewSummary}
                className="w-full rounded-full bg-[#0071e3] px-8 py-4 text-lg font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(0,113,227,0.4)]"
              >
                View Summary
              </button>
            ) : (
              <button
                onClick={handleNextQuestion}
                className="w-full rounded-full bg-[#0071e3] px-8 py-4 text-lg font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(0,113,227,0.4)]"
              >
                Next Question
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

