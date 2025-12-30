const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function testGemini() {
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
  const prompt = "Say hello in one sentence";
  const result = await model.generateContent(prompt);
  console.log(result.response.text());
}

testGemini();