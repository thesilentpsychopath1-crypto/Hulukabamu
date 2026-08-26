# LEARNEX AI

A mobile-first educational AI chat UI inspired by the supplied LEARNEX AI references.

## Included
- Root-level deployment files — **no `src` folder**
- Responsive chat UI
- Supplied chat background, splash screen, and logo assets
- Three-dot style menu with New Chat, Chat History, and Clear Current Chat
- Persistent chat history in the browser
- Bengali + English responses
- Gemini API server endpoint
- Default model: `gemini-3.6-flash`

## Render deployment
1. Upload every file in this folder to the root of your GitHub repository.
2. Create a Render Web Service from the repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add Environment Variable:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-3.6-flash` (already set by `render.yaml`)

The API key stays server-side; do not put it in `app.js` or `index.html`.
