# ViralLens Frontend

The repository root is the Next.js 15 frontend project. It uses the App Router, React, TypeScript, and Tailwind CSS to provide account access, PDF uploads, document management, and document-grounded chat through the ViralLens API.

## Requirements

- Node.js 18.18 or newer
- npm
- A running ViralLens API for authentication and application use

## Local development

Run these commands from the repository root:

```bash
npm ci
npm run dev
```

If you need to override the local API address, copy `.env.example` to `.env.local` if that file does not already exist, then set `NEXT_PUBLIC_API_URL`. The example points to `http://localhost:8080/api`.

Open [http://localhost:3000](http://localhost:3000). The API must be running and reachable from the browser. The development server reloads source changes automatically.

## What not to do while using ViralLens

- Do not upload files other than PDFs, or upload password-protected, damaged, or image-only/scanned PDFs. ViralLens is intended for text-based PDFs, and the server enforces the configured upload limit.
- Do not upload confidential, sensitive, or otherwise restricted documents unless you are authorized to process and store them in the connected API.
- Do not share account passwords or bearer tokens. ViralLens stores the current login token in browser session storage.
- Do not select more than one document at a time. The document selection is a single-document filter; with no document selected, chat searches all uploaded documents.
- Do not expect chat answers to cover topics that are not present in your uploaded documents. Ask specific questions and verify the cited excerpts and page numbers.
- Do not treat a generated answer as a substitute for reviewing the source document or for professional legal, medical, financial, or other expert advice.
- Do not assume that answers or sources are always complete or current. Check the original PDF before making important decisions.
- Do not put passwords, API keys, or other secrets in `NEXT_PUBLIC_API_URL` or any other `NEXT_PUBLIC_*` environment variable.
- Do not use `http://localhost:8080/api` as the API address for a deployed Netlify site; it points to the visitor's own device rather than your API server.
- Do not delete a document unless you intend to remove the document and its indexed chunks permanently.

## Environment configuration

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes in production | Base URL for the API, including its `/api` prefix, for example `https://api.example.com/api`. Local development defaults to `http://localhost:8080/api` when the variable is omitted. |

`NEXT_PUBLIC_*` values are included in browser code. Use this variable only for the public API origin; never put API keys, passwords, or other secrets in it.

Next.js does not automatically load `.env.example`. Copy it to `.env.local` for local work. `.env.local` is ignored by Git; configure production values in the hosting provider and rebuild/redeploy after changing them.

## API contract

The client sends requests to `NEXT_PUBLIC_API_URL` and expects the API to support:

| Operation | Request |
| --- | --- |
| Sign up / log in | `POST /auth/signup` or `POST /auth/login`, JSON `{ "email": "...", "password": "..." }` |
| List documents | `GET /documents` |
| Upload a PDF | `POST /documents/upload`, multipart form field `document` |
| Delete a document | `DELETE /documents/:id` |
| Ask a question | `POST /chat`, JSON `{ "question": "...", "documentId": "..." }`; `documentId` is omitted when searching all documents |

Authenticated requests use a bearer token. The client accepts document lists as an array or as an object containing a `documents` array; document records must provide `id` or `_id`. Upload responses are expected to contain the uploaded document under `data`. Chat responses may be returned directly or under `data`, and include an `answer` plus optional `sources`.

Successful authentication responses must include a `token` and a `user.email`.

The API must allow browser requests from the deployed site origin through CORS. The production API must be publicly reachable over HTTPS; `localhost` in a deployed site refers to the visitor's own device, not the development machine.

## Commands

Run from the repository root:

```bash
npm run dev       # Start the local development server
npm run typecheck  # Run TypeScript checks
npm run build     # Create a production build
npm start         # Serve the production build
```

For a local production check, set `NEXT_PUBLIC_API_URL` in `.env.local`, run `npm run build`, then `npm start`. Stop the existing production server before rebuilding because both use the same `.next` output directory.

## Netlify deployment

1. Connect the repository to Netlify and leave the site's **Base directory** empty so it uses the repository root.
2. Set `NEXT_PUBLIC_API_URL` in the Netlify environment variables to the public HTTPS API base URL, including `/api`.
3. Use `npm run build` as the build command and the Netlify Next.js runtime/framework support for the publish output.
4. Allow the Netlify site origin in the API's CORS configuration.
5. Trigger a new deploy after setting or changing environment variables. Next.js embeds `NEXT_PUBLIC_*` values at build time.

Do not configure the deployed site to call a local API address such as `http://localhost:8080/api`.

## Project structure

```text
.
├── app/
│   ├── components/       # Document sidebar, chat panel, and delete dialog
│   ├── auth-screen.tsx   # Sign-up and login UI
│   ├── document-utils.ts # API document normalization
│   ├── icon.jpeg         # Next.js file-convention favicon
│   ├── layout.tsx        # Root layout and page metadata
│   ├── page.tsx          # Workspace state and API interactions
│   └── types.ts          # Shared document and chat types
├── .env.example          # Local environment template
├── package.json          # Dependencies and commands
├── next.config.ts
└── tailwind.config.ts
```
