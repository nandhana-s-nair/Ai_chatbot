# AI Chatbot Web App

HTML, CSS, JavaScript, a mock login page and the Groq API. No packages to install.

## Run locally (Node.js 22 or newer)
1. Create a free API key at https://console.groq.com/keys
2. Copy `.env.example` to `.env` and paste your key into it
3. Run `npm start`
4. Open http://localhost:3000

## Deploy on Vercel
1. Push this folder to a GitHub repository (`.env` is ignored, so the key is not uploaded)
2. On https://vercel.com choose Add New > Project and import the repository
3. Framework preset: Other
4. Add the environment variable `GROQ_API_KEY`
5. Click Deploy

## How it works
Browser -> `/api/chat` (server function) -> Groq -> reply shown in the chat.
The default model is `openai/gpt-oss-20b`; set `GROQ_MODEL` to change it.

## Limitations
Authentication is a mock. Accounts are stored in the browser's localStorage, so they
do not carry across devices, and `/api/chat` itself is not protected. A real app
would verify users on the server with a database or an auth service.
