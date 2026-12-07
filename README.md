# Bonvoy | ECE1724 Web Final Project

**Live application:** [Open Bonvoy](https://104.248.107.19/). The deployed site has sample travel stories and destinations for browsing. The local setup below starts with an empty database; it does not copy hosted data. The live site is convenient for a preview, but the grader can build this checkout locally as described below.

## Team

| Name | Student number | Preferred email |
| --- | --- | --- |
| Xiangpeng Ji | 1012482225 | xiangpeng.ji@mail.utoronto.ca |
| Zheyuan Wei | 1007626133 | zheyuan.wei@mail.utoronto.ca |
| Jett Lu | 1013970268 | jett.lu@mail.utoronto.ca |

## Motivation and objectives

Travel recommendations are usually split across group chats, photo albums, and bookmarks. A reader might see a photo they like but have to ask where it was taken or search through an old conversation for the details. An author has the opposite problem: the photo, destination, and practical tip are easy to share separately but harder to keep together. Bonvoy puts the story, images, and destination in one place, so a reader can discover a trip and save it for later.

The project focuses on two connected journeys:

1. **For authors:** verify an account, sign in, publish a travel story, optionally attach a location and photos, and return later to edit that same story.
2. **For readers:** browse the feed or search by destination, open a story, and use comments, likes, and bookmarks to interact with it or find it again.

The engineering objective was to support both journeys across a browser UI, an API, a relational database, and external services, with clear ownership rules and meaningful handling of partial failures. The goal was a usable travel journal, not a booking platform or a general-purpose social network.

## Technical stack and architecture

We chose **Option B: separate frontend and backend**. Next.js App Router and React render the browser experience; Express owns the application rules, authentication and authorization, database queries, and provider calls. Both applications use TypeScript and communicate over a JSON REST API, with multipart requests for images. Keeping those responsibilities separate lets the frontend team change screens and forms without moving ownership checks or database access into the UI. The trade-off is an explicit API contract, plus browser origin and cookie settings that must agree between the two applications.

| Course area | Implementation |
| --- | --- |
| Frontend | TypeScript, React, and Next.js App Router. The responsive screens use shared styles and feature-specific CSS. Tailwind, shadcn, and Radix are listed as dependencies, but the styled screens in this checkout primarily use CSS; package entries alone do not show library usage. |
| Backend and database | TypeScript and Express expose REST endpoints. Prisma and PostgreSQL store account and session records, destinations, posts, and interactions. Prisma migrations initialize the schema for a fresh local database. |
| Cloud file storage | The backend writes photo objects to DigitalOcean Spaces and stores their references with the post. The browser retrieves photos through time-limited signed links without receiving storage credentials. |
| Deployment | The hosted preview is on DigitalOcean. For local reproduction, Docker Compose runs the frontend, API, and PostgreSQL and does not reuse the hosted database. |

Web commit `606f861` synced the application from the ECE1779 snapshot `dfacb43` for local integration. This report describes the checkout being evaluated and distinguishes that shared snapshot from the individual Web contributions below. The separate Cloud admin and operations demo is not counted as a Web deliverable.

### Main API flows

| Request | Purpose |
| --- | --- |
| `POST /api/auth/login`, `POST /api/auth/token/refresh`, `POST /api/auth/logout` | Create, refresh, or end a browser session. |
| `GET /api/places/search?q=Toronto` | Look up places through the authenticated Bonvoy API. |
| `POST /api/posts`, `PATCH /api/posts/:id` | Create a story or update an existing one as its author. |
| `PUT /api/posts/:id/image`, `GET /api/posts/:id/image-url` | Upload a cover image or obtain a short-lived URL to read it. |
| `GET /api/conversations/:id/messages?after=<message-id>` | Fetch newer messages in a conversation when messaging is enabled. |

## Advanced features

### 1. User authentication and authorization

Registration verifies ownership of the email before the account can sign in. The browser keeps the short-lived JWT access token in memory and sends it with authenticated API requests. The refresh token lives in an HttpOnly cookie so client-side JavaScript does not need to read it. The backend checks that the session is still valid, and checks story ownership before allowing an edit or upload. This separates authentication (who is signed in) from authorization (what that person may change).

### 2. Live updates through polling

The source includes direct and travel-group messaging. While a signed-in user's tab is visible, the client polls about every three seconds. For an open conversation it asks for messages **after** the latest message already shown, then merges the new messages into the view without reloading the page. The client pauses when the tab is hidden or the session changes, avoids overlapping requests, and backs off up to 30 seconds on retryable failures. Polling is simpler to run with the existing REST API, but delivery is not instantaneous and periodic requests still incur overhead. It is not WebSocket push.

Live messaging is gated by `ENABLE_PRIVATE_MESSAGING`, backend TLS, and an HTTPS frontend origin. The default HTTP Compose setup does not enable it; the UI can show a preview when live messaging is unavailable. This report does not claim a deployed two-account messaging test.

### 3. External API and service integration

- **Geoapify** returns suggestions for places outside the local catalog. Express keeps the API key on the server and distinguishes an external place ID from an existing database destination ID.
- **Gmail API** sends signup verification and password-reset messages. Authorization is handled on the server with OAuth; the browser never receives the Gmail credentials.
- **DigitalOcean Spaces** supplies core photo storage. The API validates the upload, stores the object separately from the relational data, and returns a signed image URL. A failed upload can be retried without publishing a duplicate story. Basic upload/download is a core requirement, not an extra advanced feature on its own.

## User guide

1. **Set up an account.** Register, open the email verification link, and sign in.
2. **Publish and edit.** Open the new-story form, enter a title and story, and optionally choose a destination and add photos. Publish, reopen the same story, and choose Edit while signed in as its author. The current checkout supports a cover and additional gallery photos.
3. **Discover and save.** Browse Explore, search for a destination, or open a story from the feed. After signing in, save a story and find it again in Saved or Profile. Destination recommendations use rule-based preference and rating signals; they are not described as an external AI feature.

## Development guide

**Prerequisites:** Docker with Compose, and a configured `backend/.env.local`. Keep the existing `JWT_SECRET_HEX`. For a fresh checkout, `backend/.env.example` lists the settings. Use approved development values for Gmail OAuth, Geoapify, and DigitalOcean Spaces to exercise email, external place search, and photo uploads. Do not commit the local configuration. Compose supplies the database URL and frontend origin and configures the frontend's API URL at build time.

From the repository root, start everything with one command:

```sh
docker compose up -d --build --wait
```

Open [Bonvoy locally](http://127.0.0.1:45822/). Compose starts PostgreSQL 16, applies Prisma migrations, and launches the API and frontend. A fresh local database is empty; use the hosted preview to browse sample data. If the UI loads before the backend is ready, give the migrations a moment and check the [API health endpoint](http://127.0.0.1:45821/health).

To verify the main flow manually, register and verify an account, search for a destination, publish a story with a photo, then reopen and edit it. Use `docker compose logs backend` if the API does not come up, and `docker compose down` to stop the stack without deleting its data.

## AI assistance and verification

We used AI to clarify requirements, compare designs, and plan the order of implementation. One suggestion was to put frontend and backend in Next.js. That would simplify running one app, but it did not account for our team's division of responsibilities; we chose the separate Express API and checked the design against the actual frontend/API flow. We used manual checks of the running application and inspected the relevant request paths rather than treating AI output as evidence. Representative interactions belong in the accompanying AI interaction record.

## Individual contributions

- **Xiangpeng Ji:** Backend and database work, focused on account APIs and email verification, session refresh, current-user, and sign-out flows.
- **Zheyuan Wei:** Next.js pages and reusable UI, responsive layouts, forms, and integration of frontend workflows with the API, including personalized discovery and travel circles.
- **Jett Lu:** Service integration in the proposal; Web commits cover saved stories and profile feeds, a messaging preview, draft recovery, and story sharing.

The team considers the overall contribution approximately equal. Each member took primary responsibility for a different part of the project and contributed to getting the application working end to end.

## Lessons learned

A healthy API does not tell us whether the browser can complete a workflow that also depends on cookie settings, email, cloud storage, or an external lookup. Documenting the expected behavior across those boundaries makes it easier to reproduce a problem. A clean local stack and a hosted site with sample data serve different purposes, so we document both.

## Video Demo

https://drive.google.com/file/d/1nCi-rX2_A_fhrMFJANm76JR1Pz7dl7EB/view?usp=sharing
