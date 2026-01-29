# Changelog

All notable changes to the Interview Prep Coach will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

### Added
- **Session Summary Export**: Users can save their interview results after completing a session
  - "Copy to Clipboard" button copies full summary (questions, answers, feedback) as formatted text
  - "Download Summary" button downloads a `.txt` file with the complete session
  - Includes header with date, target role, experience level, and tech stack
  - Full feedback included (what worked, what to improve, stronger version if provided)
  - PostHog tracking for `summary_exported` event with `export_type` (clipboard/download)
  - Addresses user feedback: "It would be GREAT if all of that got sent to me/the user somehow"
- **Clearer Intent Upfront**: Intent section above each question showing expectations
  - Target: Mid-level roles (3-5 years)
  - Length: 150-250 words
  - Goal: Specific situation + your action + measurable result
  - Time: 3-5 minutes
  - Helps users understand expectations before reading the question
- **STAR Skeleton Structure**: Replaced full narrative example with structure-only guidance
  - Shows STAR framework (Situation, Task, Action, Result) with prompts
  - Removes content anchoring from specific examples
  - Includes note: "This shows structure only. Your real experience is always better."
  - Focuses users on structure rather than copying a specific story
- **Benchmarking Analysis**: Comprehensive level comparison and calibration feedback
  - Compares answers against junior (1-2yr), mid-level (3-5yr), and senior (5+yr) candidates
  - Shows what successful candidates at target level include (3 specific, actionable items)
  - Highlights red flags interviewers notice (2-3 concrete issues)
  - Level assessment with demonstrated vs target level and specific gap analysis
  - FAANG interviewer perspective with direct, calibrating feedback for self-taught developers
  - Integrated into existing feedback display with conditional rendering

### Changed
- **Feedback Prompt**: Enhanced from supportive coach to senior FAANG interviewer perspective
- **API Response Structure**: Added optional `benchmark` field with comparison, successful candidate elements, red flags, and level assessment

---

## [0.3.0] - 2026-01-15

### Added
- **PostHog Analytics Integration**: Full funnel tracking for user journey analysis
  - `background_form_submitted`: Tracks when users complete the background form with experience level, tech stack count, and target role
  - `question_viewed`: Tracks when each interview question is displayed (includes question number and text)
  - `answer_submitted`: Tracks when users submit answers (includes answer length and question number)
  - `feedback_viewed`: Tracks when AI-generated feedback is displayed
  - `interview_completed`: Tracks successful completion of all 3 questions
  - `interview_start_clicked`: Tracks clicks on the landing page CTA (previously added)
  - Automatic pageview and page leave tracking
  - Web vitals performance monitoring

### Technical
- Integrated PostHog SDK with custom provider wrapper
- Added event tracking to background form submission flow
- Added event tracking to interview session lifecycle (question views, answer submissions, feedback display)
- Configured environment variables for PostHog API key and host
- All events include session_id for funnel analysis

---

## [0.2.0] - 2026-01-11

### Added
- **Anxiety Normalization Copy**: "Most people freeze on the first question — that's normal." shown above first question only
- **CHANGELOG.md**: Living document to track all project changes

### Changed
- **Question Generation Prompt**: Conversational "friendly hiring manager" tone, validates freelance/personal projects, questions under 25 words
- **First Question Copy**: Shortened from 28 to 19 words ("When did you pick up a new tech quickly for a project—paid or personal?")
- **Feedback Prompt**: Supportive coach style with validation-first approach ("Solid start", "Good instinct")
- **Feedback Structure**: Max 4 bullets per section, skips reframedExample unless answer is weak
- **Feedback Schema**: Reverted to `whatToImprove` / `reframedExample` (optional) structure
- **Summary Page CTA**: New copy with 2-minute survey link, pricing validation section, and Twitter/X share

### Fixed
- TypeScript build error from mismatched feedback field names between prompt and UI
- Missing UI changes not included in previous commit

---

## [0.1.0] - 2026-01-10

### Added
- Initial release of Interview Prep Coach
- Background collection form (experience, tech stack, target role, biggest fear)
- AI-generated behavioral interview questions via Gemini API
- Answer submission with AI feedback
- Summary page with key takeaways per question
- localStorage persistence for sessions
- Mobile-responsive dark theme UI

---

## Version History

| Version | Date | Summary |
|---------|------|---------|
| 0.3.0 | 2026-01-15 | PostHog analytics and funnel tracking |
| 0.2.0 | 2026-01-11 | Conversational prompts, copy improvements |
| 0.1.0 | 2026-01-10 | Initial release |
