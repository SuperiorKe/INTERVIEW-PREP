# Changelog

All notable changes to the Interview Prep Coach will be documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased]

---

## [0.2.0] - 2026-01-11

### Changed
- **Question Generation Prompt**: Rewrote to use conversational "friendly hiring manager" tone instead of formal interviewer voice
- **First Question Copy**: Shortened from 28 to 19 words, now validates freelance and personal projects
- **Feedback Prompt**: Replaced with conversational "senior engineer texting a friend" style
- **Feedback Schema**: Reverted to `whatToImprove` / `reframedExample` (optional) structure
- **Summary Page CTA**: New copy with survey link, pricing validation section, and Twitter share

### Fixed
- TypeScript build error from mismatched feedback field names between prompt and UI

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
