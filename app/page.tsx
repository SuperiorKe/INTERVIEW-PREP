'use client'

import Link from "next/link";
import { usePostHog } from 'posthog-js/react'

export default function Home() {
  const posthog = usePostHog()

  const handleStartInterview = () => {
    posthog?.capture('interview_start_clicked', {
      source: 'landing_page',
      timestamp: new Date().toISOString(),
    })
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black font-sans">
      {/* Subtle gradient background - Apple style */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a] via-black to-black" />
      
      {/* Main content */}
      <main className="relative z-10 flex flex-col items-center justify-center px-6 text-center sm:px-8">
        {/* Headline */}
        <h1 className="mb-6 max-w-4xl text-5xl font-semibold leading-tight tracking-tight text-[#f5f5f7] sm:text-6xl sm:leading-tight lg:text-7xl lg:leading-tight">
          Practice Behavioral Interviews Built for Self-Taught Developers
        </h1>
        
        {/* Subheading */}
        <p className="mb-12 max-w-2xl text-xl leading-relaxed text-[#86868b] sm:text-2xl sm:leading-relaxed">
          Get AI-powered personalized questions and actionable feedback. No generic templates.
        </p>
        
        {/* CTA Button */}
        <Link
          href="/interview/new"
          onClick={handleStartInterview}
          className="group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-[#0071e3] px-8 py-4 text-lg font-medium text-white transition-all duration-200 hover:scale-105 hover:shadow-[0_0_40px_rgba(0,113,227,0.4)] sm:px-10 sm:py-5 sm:text-xl"
        >
          Start Free Practice Interview
        </Link>
      </main>
    </div>
  );
}
