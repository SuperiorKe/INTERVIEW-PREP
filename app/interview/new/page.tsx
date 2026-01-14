"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { usePostHog } from "posthog-js/react";

export default function NewInterview() {
  const router = useRouter();
  const posthog = usePostHog();
  
  // Form state
  const [experienceYears, setExperienceYears] = useState("");
  const [techStack, setTechStack] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [biggestFear, setBiggestFear] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Character counter for biggest fear
  const fearCharCount = biggestFear.length;
  const maxFearChars = 200;

  // Form validation - all fields must be filled
  const isFormValid =
    experienceYears !== "" &&
    techStack.trim() !== "" &&
    targetRole.trim() !== "" &&
    biggestFear.trim() !== "";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isFormValid) return;

    setIsSubmitting(true);

    try {
      // Generate unique session ID using browser's crypto API
      const sessionId = crypto.randomUUID();

      // Parse tech stack from comma-separated string to array
      // Example: "React, Node.js, PostgreSQL" → ["React", "Node.js", "PostgreSQL"]
      const techStackArray = techStack
        .split(",")
        .map((tech) => tech.trim())
        .filter((tech) => tech !== "");

      // Track background form submission
      posthog?.capture("background_form_submitted", {
        session_id: sessionId,
        experience_years: experienceYears,
        tech_stack_count: techStackArray.length,
        target_role: targetRole,
      });

      // Build session data structure matching SPEC.md
      const sessionData = {
        sessionId,
        createdAt: Date.now(),
        background: {
          experienceYears,
          techStack: techStackArray,
          targetRole,
          biggestFear,
        },
        questions: [],
        currentQuestionIndex: 0,
      };

      // Save to localStorage for persistence across page navigations
      localStorage.setItem(
        `interview_session_${sessionId}`,
        JSON.stringify(sessionData)
      );

      // Navigate to interview session page
      router.push(`/interview/${sessionId}`);
    } catch (error) {
      console.error("Error creating interview session:", error);
      setIsSubmitting(false);
      // In production, you'd show a user-friendly error message here
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
      {/* Background gradient matching landing page */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />

      <main className="relative z-10 w-full max-w-2xl px-6 py-12 sm:px-8">
        {/* Page header */}
        <div className="mb-12 text-center">
          <h1 className="mb-4 text-4xl font-semibold tracking-tight text-[#f5f5f7] sm:text-5xl">
            Tell Us About Yourself
          </h1>
          <p className="text-lg text-[#86868b] sm:text-xl">
            We&apos;ll generate personalized questions based on your background.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Field 1: Experience Level */}
          <div>
            <label
              htmlFor="experience"
              className="mb-3 block text-base font-medium text-[#f5f5f7]"
            >
              Experience Level
            </label>
            <select
              id="experience"
              value={experienceYears}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setExperienceYears(e.target.value)
              }
              className="w-full rounded-xl border border-[#424245] bg-[#1d1d1f] px-4 py-4 text-base text-[#f5f5f7] transition-colors focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/50"
              required
            >
              <option value="">Select your experience level</option>
              <option value="Less than 1 year">Less than 1 year</option>
              <option value="1-2 years">1-2 years</option>
              <option value="2-3 years">2-3 years</option>
              <option value="3+ years">3+ years</option>
            </select>
          </div>

          {/* Field 2: Tech Stack */}
          <div>
            <label
              htmlFor="techStack"
              className="mb-3 block text-base font-medium text-[#f5f5f7]"
            >
              Tech Stack
            </label>
            <input
              id="techStack"
              type="text"
              value={techStack}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setTechStack(e.target.value)
              }
              placeholder="e.g., React, Node.js, PostgreSQL"
              className="w-full rounded-xl border border-[#424245] bg-[#1d1d1f] px-4 py-4 text-base text-[#f5f5f7] placeholder-[#86868b] transition-colors focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/50"
              required
            />
            <p className="mt-2 text-sm text-[#86868b]">
              Separate multiple with commas (e.g., React, Node.js, AWS)
            </p>
            <p className="mt-1 text-xs text-[#86868b]">
              Common: React, Vue, Angular, Node.js, Python, Django, PostgreSQL,
              MongoDB
            </p>
          </div>

          {/* Field 3: Target Role */}
          <div>
            <label
              htmlFor="targetRole"
              className="mb-3 block text-base font-medium text-[#f5f5f7]"
            >
              Target Role
            </label>
            <input
              id="targetRole"
              type="text"
              value={targetRole}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setTargetRole(e.target.value)
              }
              placeholder="e.g., Frontend Developer, Full-Stack Engineer"
              className="w-full rounded-xl border border-[#424245] bg-[#1d1d1f] px-4 py-4 text-base text-[#f5f5f7] placeholder-[#86868b] transition-colors focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/50"
              required
            />
          </div>

          {/* Field 4: Biggest Interview Fear */}
          <div>
            <label
              htmlFor="biggestFear"
              className="mb-3 block text-base font-medium text-[#f5f5f7]"
            >
              Biggest Interview Fear
            </label>
            <textarea
              id="biggestFear"
              value={biggestFear}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                setBiggestFear(e.target.value.slice(0, maxFearChars))
              }
              placeholder="e.g., I freeze when asked about past failures"
              rows={4}
              maxLength={maxFearChars}
              className="w-full resize-none rounded-xl border border-[#424245] bg-[#1d1d1f] px-4 py-4 text-base text-[#f5f5f7] placeholder-[#86868b] transition-colors focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/50"
              required
            />
            <p
              className={`mt-2 text-right text-sm transition-colors ${
                fearCharCount >= 480
                  ? "text-red-400 font-medium"
                  : "text-[#86868b]"
              }`}
            >
              {fearCharCount} / {maxFearChars}
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className="group relative w-full overflow-hidden rounded-full bg-[#0071e3] px-8 py-5 text-lg font-medium text-white transition-all duration-200 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(0,113,227,0.4)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none"
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-3">
                {/* Loading spinner */}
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
                Generating Questions...
              </span>
            ) : (
              "Generate My Interview Questions"
            )}
          </button>
        </form>
      </main>
    </div>
  );
}

