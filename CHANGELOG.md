# Changelog

All notable changes to the Interview Prep Coach will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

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
| 0.2.0 | 2026-01-11 | Conversational prompts, copy improvements |
| 0.1.0 | 2026-01-10 | Initial release |
