## Planning the first travel story workflow

### Prompt

Bonvoy started as a travel story sharing site. Our rough idea was that travelers could register, sign in, publish and browse stories, and like someone else's story. We were still deciding what belonged in the first version.

Could you help us break the work into milestones? Which modules depend on each other, what is the smallest user journey worth building end to end, and when should we add interactions such as likes? At this stage we wanted help planning the work before writing the application.

### AI Response

Start with a journey two travelers can complete. One signs in and publishes a story, and the other finds it while browsing. Set up accounts, story storage, and the pages that connect them. Define how a story can reference a destination. Once people have stories to read, social interactions have something to build on. The AI also suggested keeping the frontend and backend together in Next.js.

### What Your Team Did With It

- Our proposal put accounts and destinations first, followed by posting, browsing, search, and social interactions. We scheduled personalized discovery and real-time chat for a later milestone.
- We chose the course's Option B, a Next.js React frontend and a separate Express backend. This let three developers work in parallel with clearer responsibilities, at the cost of coordinating API inputs and outputs.
- After starting a clean Docker Compose environment, we created a story through the local API.

## Choosing how Bonvoy keeps users signed in

### Prompt

We want to build the sign-in flow ourselves. Once someone signs in, how does the backend know that a request to publish a story comes from that person? How can they refresh the page or come back later without entering their password again? When they sign out, how do we make sure their session ends?

### AI Response

The AI introduced two credentials. An access token is what the frontend sends with a protected request so the backend can identify the traveler. A refresh token lets the browser get a new access token while the traveler’s session is still active. Having both means the token sent with routine requests can expire quickly without interrupting someone who is still writing a story.

The AI suggested keeping the access token in frontend memory and the refresh token in an HttpOnly cookie. Memory clears when the page reloads, but the browser can use the cookie to renew access. Page scripts can read localStorage, while an HttpOnly cookie keeps the longer-lived credential out of their reach. On renewal, the backend checks the refresh token against its session record. If the session has expired or was revoked at logout, renewal fails.

### What Your Team Did With It

- We built the session flow to learn how it works. The frontend holds a 15-minute JWT access token in memory and sends it as a bearer token. The browser holds the refresh token in an HttpOnly cookie.
- Express stores the refresh token's hash and rotates the token on renewal. Logout revokes the session, and the refresh endpoint rejects expired or revoked sessions.
- We reviewed `access-token.ts`, `refresh-cookie.ts`, and `request.ts` to confirm token storage and that concurrent requests in one frontend session share a single refresh request.

## A simple starting point for destination recommendations

### Prompt

A new traveler has just signed up and hasn't rated any places yet. Where should we start if we want to recommend destinations they might enjoy?

### AI Response

Start with any interests the traveler has listed. Even on a first visit, those tags give us a reason to suggest a place. Filter out destinations the traveler has already visited, then look for places whose tags overlap with their interests. If they have listed none, or no tags match, start with popular destinations that have stories they can read.

Give popularity a small role when interests do match. Suppose a traveler likes hiking and nature. Destination A matches both for 6 points. B matches one for 3 points and gets an illustrative popularity bonus of 2, for 5. The numbers illustrate why one extra interest match should outweigh popularity. The actual weights can stay open.

Once the traveler starts rating places, a rating could nudge destinations with similar tags up or down. Keep that adjustment modest because one memorable hike tells us little about someone's long-term preferences.

### What Your Team Did With It

- Our recommender excludes destinations the traveler has visited or rated. It merges up to 100 places matching relevant tags or countries with up to 100 fallback places, removing duplicates. Story count prioritizes candidates within each pool and adds no points to the personal match score.
- In base scoring, any interest match adds 0.55 once to both signal and weight. For a past rating, similarity is the shared tag count divided by the square root of the product of the two tag counts, or 0.3 for a country-only match. We add similarity to weight and the signed rating value times similarity to signal. We limit `round(50 + 50 × signal / (1.5 + weight))` to 0–100. The 1.5 pulls sparse evidence toward 50.
- A hiking interest alone gives a matching destination 63. One liked place with identical tags raises that to 75 without a comparison adjustment. Each score comes with a reason. Destinations without matching evidence display no score and rank just behind a scored 50. We return up to 12 in descending order.
