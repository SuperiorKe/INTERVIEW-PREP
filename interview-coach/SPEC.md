Interview Coach MVP

Project Name: DevInterview.ai (working title)
Target Completion: February 10, 2026
Build Time: 45 days (Dec 28 - Feb 10)
Tech Stack: Next.js 14 (App Router), React, Tailwind CSS, Gemini 3 API, localStorage

Product Vision (One Sentence)
AI-powered behavioral interview coach that generates personalized questions for self-taught developers and provides actionable feedback using Gemini 3.

Core User Journey (The Only Flow That Matters)
Landing Page 
  ↓ (clicks "Start Practice Interview")
Background Form
  ↓ (submits 4 fields)
Interview Session (Question 1)
  ↓ (types answer)
AI Feedback (Question 1)
  ↓ (clicks "Next Question")
Interview Session (Question 2)
  ↓ (types answer)
AI Feedback (Question 2)
  ↓ (clicks "Next Question")
Interview Session (Question 3)
  ↓ (types answer)
AI Feedback (Question 3)
  ↓ (clicks "View Summary")
Summary Page
Total time: 15-20 minutes per session

Technical Architecture
Pages (App Router)
app/
├── page.tsx                          # Landing page
├── interview/
│   ├── new/
│   │   └── page.tsx                  # Background form
│   └── [sessionId]/
│       ├── page.tsx                  # Interview session (shows questions + answers)
│       └── summary/
│           └── page.tsx              # Summary page
└── api/
    ├── generate-questions/
    │   └── route.ts                  # POST - Generate 3 questions from background
    └── analyze-answer/
        └── route.ts                  # POST - Analyze user answer, return feedback
Data Model (localStorage)
typescriptinterface InterviewSession {
  sessionId: string;                  // UUID v4
  createdAt: number;                  // Unix timestamp
  background: {
    experienceYears: string;          // "1-2 years" | "2-3 years" | "3+ years"
    techStack: string[];              // ["React", "Node.js", "PostgreSQL"]
    targetRole: string;               // "Frontend Developer"
    biggestFear: string;              // "I blank when asked about past projects"
  };
  questions: Question[];
  currentQuestionIndex: number;       // 0, 1, or 2
  completedAt?: number;               // Unix timestamp when finished
}

interface Question {
  id: number;                         // 1, 2, 3
  text: string;                       // The behavioral question from Gemini
  userAnswer: string;                 // User's typed answer
  feedback: {
    whatWorked: string[];             // 2-3 bullet points
    whatToImprove: string[];          // 2-3 bullet points
    reframedExample?: string;         // Optional better version of their answer
  } | null;
  answeredAt?: number;                // Unix timestamp
}

API Specifications
POST /api/generate-questions
Request:
json{
  "background": {
    "experienceYears": "2-3 years",
    "techStack": ["React", "Node.js"],
    "targetRole": "Frontend Developer",
    "biggestFear": "I freeze when asked about failures"
  }
}
Response:
json{
  "questions": [
    {
      "id": 1,
      "text": "Tell me about a time you had to learn a new technology under a tight deadline in one of your freelance projects. How did you approach it?"
    },
    {
      "id": 2,
      "text": "Describe a situation where a project didn't go as planned. What did you do, and what did you learn?"
    },
    {
      "id": 3,
      "text": "As a self-taught developer, how do you stay current with React best practices without formal training?"
    }
  ]
}
```

**Gemini Prompt Template:**
```
You are an experienced technical interviewer conducting a behavioral interview for a self-taught developer.

Candidate background:
- Experience: {experienceYears}
- Tech stack: {techStack}
- Target role: {targetRole}
- Interview concern: {biggestFear}

Generate exactly 3 behavioral interview questions that:
1. Are specific to their self-taught background and tech stack
2. Address common concerns for developers at their experience level
3. Can be answered using the STAR method (Situation, Task, Action, Result)
4. Are realistic questions they'd face at companies hiring for {targetRole}

Return ONLY a JSON array of 3 questions, no other text:
[
  "Question 1 text here",
  "Question 2 text here",
  "Question 3 text here"
]

POST /api/analyze-answer
Request:
json{
  "question": "Tell me about a time you had to learn a new technology under a tight deadline...",
  "answer": "In my last freelance project, I had to learn Stripe integration in 3 days. I read the docs, watched tutorials, and built a test app first. Then I implemented it in the client's app and it worked.",
  "background": {
    "experienceYears": "2-3 years",
    "techStack": ["React", "Node.js"]
  }
}
Response:
json{
  "feedback": {
    "whatWorked": [
      "You showed resourcefulness by using multiple learning methods (docs, tutorials, practice)",
      "You demonstrated a practical approach by building a test app before production implementation"
    ],
    "whatToImprove": [
      "Add specific metrics or outcomes - did the client approve it? Were there any issues?",
      "Mention what you learned about your learning process or time management",
      "Include the 'Result' part of STAR - what was the business impact?"
    ],
    "reframedExample": "In a recent freelance project, the client needed Stripe payment integration within 3 days for a product launch. I systematically worked through the Stripe documentation, built a test implementation to understand the API flow, then integrated it into their React app. The payment system went live on schedule, processed $10K in the first week, and the client was impressed enough to refer me to another project. This experience taught me that I can pick up new technologies quickly when I combine documentation study with hands-on experimentation."
  }
}
```

**Gemini Prompt Template:**
```
You are an expert technical interview coach helping a self-taught developer improve their behavioral interview answers.

Question asked: {question}

Candidate's answer: {answer}

Candidate background:
- Experience: {experienceYears}
- Tech stack: {techStack}

Analyze this answer and provide:
1. What worked well (2-3 specific points)
2. What could be improved (2-3 specific, actionable suggestions)
3. A reframed example that incorporates the improvements (optional - only if answer needs significant work)

Focus on:
- STAR method completeness (Situation, Task, Action, Result)
- Specificity and concrete details
- Demonstrating growth mindset and learning ability
- Framing self-taught background as a strength

Return response as JSON:
{
  "whatWorked": ["point 1", "point 2"],
  "whatToImprove": ["suggestion 1", "suggestion 2"],
  "reframedExample": "improved version here" // optional
}
```

---

### UI Components & Pages

#### 1. Landing Page (`app/page.tsx`)

**Copy:**
- Headline: "Practice Behavioral Interviews Built for Self-Taught Developers"
- Subheading: "Get AI-powered personalized questions and actionable feedback. No generic templates."
- CTA Button: "Start Free Practice Interview"

**Design:**
- Clean, minimal
- Dark mode preferred
- One CTA button, centered
- No navigation (it's a single-purpose app for MVP)

**Technical:**
- On CTA click → navigate to `/interview/new`
- No authentication required
- No tracking for MVP

---

#### 2. Background Form (`app/interview/new/page.tsx`)

**Fields:**
1. **Experience Level** (dropdown)
   - "Less than 1 year"
   - "1-2 years"
   - "2-3 years"
   - "3+ years"

2. **Tech Stack** (multi-select or comma-separated input)
   - Common options: React, Vue, Angular, Node.js, Python, Django, PostgreSQL, MongoDB
   - Allow custom input

3. **Target Role** (text input)
   - Placeholder: "e.g., Frontend Developer, Full-Stack Engineer"

4. **Biggest Interview Fear** (textarea)
   - Placeholder: "e.g., I freeze when asked about past failures"
   - Max 200 characters

**Submit button:** "Generate My Interview Questions"

**Technical:**
- Generate UUID for session
- Store form data in localStorage under key: `interview_session_{sessionId}`
- Call `/api/generate-questions`
- On success → navigate to `/interview/{sessionId}` with `currentQuestionIndex: 0`
- Loading state: Show spinner, disable button

---

#### 3. Interview Session Page (`app/interview/[sessionId]/page.tsx`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Question 1 of 3                         │
│                                         │
│ [Question text from Gemini]             │
│                                         │
│ Your Answer:                            │
│ ┌─────────────────────────────────────┐ │
│ │                                     │ │
│ │  [Textarea for answer]              │ │
│ │                                     │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Character count: 245 / 500              │
│                                         │
│ [Submit Answer] button                  │
└─────────────────────────────────────────┘
```

**Behavior:**
- Load session from localStorage using `sessionId`
- Display question based on `currentQuestionIndex`
- Answer textarea: 500 character max
- On "Submit Answer":
  - Save answer to localStorage
  - Call `/api/analyze-answer`
  - Display feedback inline (replace question/answer with feedback)
  - Show "Next Question" or "View Summary" button

**States:**
- Initial: Show question + empty textarea
- Answering: Show question + textarea with typed answer
- Loading feedback: Show spinner over textarea
- Feedback shown: Hide question/textarea, show feedback component
- All questions done: Show "View Summary" button instead of "Next Question"

---

#### 4. Feedback Component (inline on Interview Session page)

**Layout after answer submitted:**
```
┌─────────────────────────────────────────┐
│ Question 1 Feedback                     │
│                                         │
│ ✅ What Worked Well:                    │
│ • Point 1                               │
│ • Point 2                               │
│                                         │
│ 💡 What to Improve:                     │
│ • Suggestion 1                          │
│ • Suggestion 2                          │
│                                         │
│ 📝 Reframed Example: (if provided)      │
│ [Better version of answer]              │
│                                         │
│ [Next Question] or [View Summary]       │
└─────────────────────────────────────────┘
```

**Technical:**
- Render feedback from localStorage after API call completes
- "Next Question" → increment `currentQuestionIndex`, re-render page with next question
- "View Summary" → navigate to `/interview/{sessionId}/summary`

---

#### 5. Summary Page (`app/interview/[sessionId]/summary/page.tsx`)

**Layout:**
```
┌─────────────────────────────────────────┐
│ Interview Complete! 🎉                  │
│                                         │
│ You answered 3 behavioral questions.    │
│ Here's your feedback summary:           │
│                                         │
│ ─────────────────────────────────────   │
│ Question 1: [question text]             │
│ Your Answer: [first 100 chars...]       │
│ Key Takeaway: [1 sentence from feedback]│
│                                         │
│ ─────────────────────────────────────   │
│ Question 2: [question text]             │
│ Your Answer: [first 100 chars...]       │
│ Key Takeaway: [1 sentence from feedback]│
│                                         │
│ ─────────────────────────────────────   │
│ Question 3: [question text]             │
│ Your Answer: [first 100 chars...]       │
│ Key Takeaway: [1 sentence from feedback]│
│                                         │
│ [Start New Interview] button            │
└─────────────────────────────────────────┘
Technical:

Load completed session from localStorage
Display all 3 questions with truncated answers + one key improvement from each
"Start New Interview" → navigate to /interview/new


Environment Variables
bash# .env.local
GEMINI_API_KEY=your_gemini_3_api_key_here

Dependencies (package.json)
json{
  "dependencies": {
    "next": "14.0.4",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "uuid": "^9.0.0",
    "@google/generative-ai": "^0.1.3"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "@types/uuid": "^9.0.0",
    "typescript": "^5",
    "tailwindcss": "^3.3.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32"
  }
}

Error Handling
API Errors:

Gemini API fails → Show error message: "Could not generate questions. Please try again."
Network timeout → Show: "Connection issue. Check your internet and retry."
Rate limit → Show: "Too many requests. Wait 30 seconds and try again."

User Errors:

Empty answer submission → Show: "Please write an answer before submitting."
Session not found in localStorage → Redirect to /interview/new

All errors should:

Not crash the app
Show user-friendly message
Log to console for debugging
Provide a retry action


Non-Functional Requirements
Performance:

API response time: <5 seconds for question generation
API response time: <8 seconds for answer analysis
Page load time: <2 seconds
Works on Chrome, Firefox, Safari (latest versions)

Data:

All data stored in browser localStorage
No user authentication required
Sessions persist until user clears browser data
No data sent to backend except Gemini API calls

Accessibility:

Keyboard navigation works
Form labels properly associated
Error messages announced to screen readers
Sufficient color contrast


Out of Scope (DO NOT BUILD - These are v2)
❌ User accounts / authentication
❌ Payment integration
❌ Technical interview questions
❌ Company-specific prep
❌ Voice recording
❌ STAR method coaching module
❌ Interview history across devices
❌ Social sharing
❌ Mobile app
❌ Resume upload
❌ Email notifications
❌ Progress tracking across sessions
❌ Leaderboards
❌ Community features
If you find yourself building any of these, STOP immediately.

Testing Checklist (Before Demo on Jan 20)

 Happy path works end-to-end (landing → form → 3 questions → summary)
 Gemini generates relevant, personalized questions
 Feedback is specific and actionable (not generic)
 localStorage persists data correctly
 Error states display properly
 Works on mobile viewport
 Can complete interview in under 20 minutes
 "Start New Interview" clears old session and creates new one
 All 3 questions can be answered without bugs


Success Metrics (After Launch)
For Hackathon Demo:

Demo video shows complete flow (5 minutes max)
Questions feel personalized to self-taught developers
Feedback is specific enough to improve real answers
No crashes or bugs during demo

For Real Users (Post-Hackathon):

10 people complete a full interview by March 31
Avg session completion time: 15-20 minutes
Users report feedback was helpful (qualitative)


Development Timeline (6 Weeks)
Week 1 (Dec 28-Jan 3):

✅ Project setup (Next.js + Tailwind)
✅ Landing page
✅ Background form with localStorage
✅ Gemini API integration (test with hardcoded prompt)

Week 2 (Jan 4-10):

Interview session page (display questions)
Answer textarea + character counter
/api/analyze-answer endpoint
Feedback display component

Week 3 (Jan 11-17):

Multi-question flow (currentQuestionIndex logic)
Summary page
Error handling for all API calls
localStorage session management

Week 4 (Jan 18-24):

UI polish (spacing, colors, loading states)
Mobile responsive design
Test full flow 10+ times
Record demo video

Week 5 (Jan 25-Feb 1):

Bug fixes from testing
Improve Gemini prompts based on real usage
Add small UX improvements (better copy, clearer CTAs)

Week 6 (Feb 2-10):

Final testing
Deploy to Vercel
Create hackathon submission
Public launch prep