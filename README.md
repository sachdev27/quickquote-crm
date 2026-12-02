# Tarko CRM

Quick quotes for Sakhi Industries (Tarko, Kartex): HDPE pipe, sprinkler pipe and fittings.
Runs on Cloudflare Workers + D1, login via Cloudflare Access.

## Run locally

```bash
./dev.sh
```

(`dev.sh` picks Node 22+, installs packages if needed, then runs `npm run local`.)

Deploy: `./deploy.sh` from `main` (runs the checks, asks, then `npm run deploy`). Merging does not deploy.

Applies migrations to a local D1 (`.wrangler/state`) and starts the dev server at the URL Vite prints (usually http://localhost:8080).

## Deploy

One-time setup:

1. `npx wrangler login`
2. `npx wrangler d1 create tarko-crm` and paste the `database_id` into `wrangler.jsonc`
3. Cloudflare Zero Trust → Access → Applications: protect the app's hostname, then put the team domain and AUD tag in `wrangler.jsonc` (`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`)

Then every release:

```bash
npm run deploy
```

Applies pending D1 migrations, builds, and deploys the Worker.

## Testing and deploying

There is no GitHub CI. Both happen on this machine:

- `npm run check`: typecheck, lint, tests and a production build.
- `./deploy.sh`: from an up-to-date `main`, runs the checks, asks to confirm, then applies D1 migrations
  and deploys. Run `npx wrangler login` once, with the Cloudflare account that holds `tarko-crm`.

## AI Quote (enquiry → draft quote)

`/ai-quote` reads a pasted email or an attached PDF/image, extracts the customer and product lines with an
LLM, matches them to the catalog and opens a draft in the quote form. Prices always come from the CRM's
pricing, never from the model.

- Set the key: `npx wrangler secret put GEMINI_API_KEY` (production) or add `GEMINI_API_KEY=...` to `.dev.vars` (local).
- Optional: `AI_MODEL` (default `gemini-3.5-flash-lite`) and `AI_PROVIDER` (default `gemini`).
- Another vendor: implement `AiProvider` in `src/data/ai.server.ts` and register it in `PROVIDERS`.
- Mailbox later: poll the inbox, build an `InboundMessage` (`src/lib/ai/inbound.ts`) and call the same pipeline.

### Gmail inbox for AI Quote (sales@tarko.in)

The **Gmail inbox** tab lists emails from one shared mailbox and sends the chosen one (body plus
PDF/Word/Excel/image attachments) through the same AI pipeline. Read-only (`gmail.readonly`); no DNS or
MX changes, so Workspace mail is untouched.

1. Google Cloud Console → new project → enable **Gmail API**.
2. **OAuth consent screen** → user type **Internal** (Workspace only, no Google review needed).
3. **Credentials → OAuth client ID → Web application**, authorised redirect URI
   `https://crm.tarko.in/gmail-callback`.
4. Cloudflare secrets: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (`wrangler secret put ...`).
5. Optional variables: `GMAIL_ACCOUNT` (default `sales@tarko.in`, the only mailbox that can be connected)
   and `GMAIL_LABEL` (default `Quotes`).
6. In the CRM, an admin opens AI Quote → Gmail inbox → **Connect**. Give the label `Quotes` to enquiry emails.

Non-admins only see emails carrying the label; admins can switch to the whole inbox. The refresh token is
stored AES-GCM encrypted in the `settings` table and is never sent to the browser.
