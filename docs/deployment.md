# Rohaa submission deployment

## Preflight

1. Use Node 24. Run `npm ci --include=dev`, `npm run build`, then `node --test tests/productionTest.js`. The test uses an isolated temporary database and makes no AI requests.
2. Review `git status --short`. Include new source files, Dockerfile and .dockerignore in the deployment branch. Keep .env and SQLite files local. Deploy only after the changes have been pushed.
3. Check the Gemini account's quota and billing separately. Hosting credits do not cover Gemini.

## Single service on Railway

1. Use a Free or Trial workspace. Connect the GitHub repository and select the branch containing the tested code. Use the repository root. The Dockerfile builds the UI and starts the API together.
2. Attach a persistent volume at `/data` to this service. Use one replica. Rohaa reads RAILWAY_VOLUME_MOUNT_PATH and refuses Railway startup without it. New storage starts empty.
3. Set GEMINI_API_KEY privately in service variables and GEMINI_MODEL to the working model from your local .env. Leave PORT to Railway. Leave VITE_API_BASE_URL unset.
4. Set the health check to `/api/health`. Deploy and generate a public HTTPS domain. Verify one fictional analysis immediately because limited trials restrict outbound access.
5. Register a demo account, create a project, submit a correction, reload, then verify the saved project after a service restart. Try a guest session in a private window.
6. Check remaining free usage and open the app before judging. Keep a local demo available.

[Free plan limits](https://docs.railway.com/pricing/free-plan) · [Persistent volumes](https://docs.railway.com/volumes) · [Public domains](https://docs.railway.com/networking/public-networking)

## Vercel with Supabase

1. Use Node 24 and the repository root. Vercel builds Vite into `dist` and routes `/api/*` to the Express function in `api/rohaa.js`. Keep Vercel system environment variables enabled.
2. Set `DATABASE_URL` to the Supabase transaction pooler URI (port 6543) on the server. Run `npm run db:setup` once locally against that database before the first deployment. Existing SQLite accounts stay on the local machine.
3. Import the reviewed branch in Vercel. Configure DATABASE_URL, GEMINI_API_KEY and GEMINI_MODEL privately in the environment you intend to deploy. Leave VITE_API_BASE_URL and PORT unset.
4. Check /api/health, register a demo account, create a fictional brief, resolve a contradiction and sign in again. Check the submitted link in a private window for access restrictions.
5. Confirm the production deployment uses the tested commit. A feature branch normally creates a preview. Promote the tested deployment or merge the reviewed branch per the team workflow.
