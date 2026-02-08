AI Interview Coach

AI-powered behavioral interview coach built specifically for self-taught developers.

## What It Does

Generates personalized behavioral interview questions based on your background (experience level, tech stack, target role) and provides real-time AI feedback on your answers using Google's Gemini API.

## Built For

Self-taught developers with 1-3 years of freelance/side project experience who are preparing for their first full-time tech role.

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS
- **AI**: Google Gemini API
- **Storage**: Browser localStorage (no auth required)
- **Hosting**: Vercel

## Current Status

🚧 **MVP Complete** (Dec 28, 2025)

Core features working:
- Background intake form
- AI question generation (3 personalized behavioral questions)
- Answer submission with character limit
- AI-powered feedback (what worked, what to improve, reframed examples)
- Summary page with key takeaways

## Roadmap

- [x] Core interview flow
- [ ] Deploy to production (Dec 29)
- [ ] Soft launch (Dec 30)
- [ ] User feedback iteration (Jan 1-20)
- [ ] Public demo reveal (Jan 20)
- [ ] Gemini Hackathon submission (Feb 10)

## Local Development
```bash
# Clone the repo
git clone https://github.com/yourusername/interview-coach.git

# Install dependencies
npm install

# Add your Gemini API key to .env.local
GEMINI_API_KEY=your_api_key_here

# Run dev server
npm run dev
```

## Why This Exists

I'm a self-taught developer who experienced firsthand how brutal behavioral interviews can be without formal CS training or bootcamp networks. Existing tools (LeetCode, Pramp) focus on technical interviews but don't address the unique challenges self-taught devs face with behavioral questions—impostor syndrome, lack of "professional" experience, anxiety about gaps in credentials.

This tool helps self-taught developers practice behavioral interviews in a low-stakes environment with personalized, constructive feedback.

## Contributing

Not accepting contributions yet (MVP phase). After soft launch, I'll open issues for feature requests.

## License

MIT

## Contact

Built by [Kenn Macharia](https://x.com/Superior_Kenn) - Self-taught developer based in Thika, Kenya

---

**Building in public. Follow the journey.**
