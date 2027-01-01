# Rohaa

[Try Rohaa](https://rohaa.vercel.app/) · [Two-minute demo and sample messages](docs/demo.md) · [Deployment guide](docs/deployment.md)

> “We need a simple three-page website with Home, Menu, About Us and Contact.”

That’s four page names. Which two should share a page? And does “simple booking” mean a WhatsApp link or a reservation system?

Rohaa helps freelancers and clients settle those decisions before development starts. It turns a conversation into a project brief, links findings to the client’s words and updates the scope as answers arrive.

## Try it without an account

Choose **Continue as guest**, then **New project brief**. Paste the [café request](docs/demo.md#original-request), select **Analyse request** and open the project when it’s ready.

| Feature | What to look for |
| --- | --- |
| Evidence-Linked Brief | Expand a finding to highlight its source in the client’s message. Review confirmed requirements, unclear terms, missing decisions and exclusions. |
| Expectation Gap Simulator | Compare two plausible interpretations of the same wording before estimating the work. |
| Contradiction Detection | Inspect conflicting instructions side by side and ask the client which one to follow. |
| Living Brief | Review the updated scope, edit the brief, track deliverables and print a client sign-off sheet. |

Open **Client questions**, paste the sample reply and select **Save & update brief**. Check that the page decision moves into Confirmed while the original budget stays intact.

## How it works

The React frontend sends the request and replies to an Express API. The server numbers message fragments and asks Gemini for structured findings with source IDs. Rohaa retrieves the original wording, validates the response with Zod and checks references before updating the brief. A separate page-count check catches explicit list mismatches.

A valid quote proves the words appeared in the conversation. The client still needs to confirm the interpretation. Review the report before signing.

## Run locally

Use Node.js 24, npm and a Gemini API key. From the repository root, run the following in PowerShell on first setup.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env`. Leave `DATABASE_URL` blank for local SQLite. For Supabase, set the transaction pooler URI and run `npm run db:setup` once. Keep credentials out of Git and client-side variables.

Run `npm run server` in one terminal and `npm run dev` in another. Open the local URL printed by Vite. The backend defaults to port 5000. Check [API health](http://localhost:5000/api/health) if the frontend cannot connect.

## Verification

```sh
npm run build
node --test tests/productionTest.js tests/authTest.js tests/contradictionTest.js tests/replyTest.js tests/evidenceTest.js tests/analysisLimitTest.js
```

These checks use isolated data. Run the [browser demo](docs/demo.md) separately to exercise live AI analysis.

## Data and deployment

- Guest projects stay in the current browser. Signed-in workspaces use Supabase PostgreSQL in production.
- Client messages go to Gemini for analysis, including in guest mode. Use fictional data for demonstrations.
- Printed reports omit the conversation history but include evidence excerpts.
- The analysis endpoint allows 10 requests per IP per fixed minute. Vercel instances share counters through PostgreSQL.
- Vercel serves the Vite build and routes API requests to Express. See [Vercel with Supabase](docs/deployment.md#vercel-with-supabase).

Built by **Ronak Kesarwani and Hansika Challagundla** · The Strikers · CodeOfDuty Hackathon
