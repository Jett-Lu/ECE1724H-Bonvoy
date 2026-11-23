// With a running frontend configured for the isolated API URL below:
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs node scripts/smoke-composer.mjs
// BROWSER_EXECUTABLE optionally points to a compatible Chromium browser.
import assert from "node:assert/strict";

const playwright = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const frontend = new URL(process.env.FRONTEND_URL || "http://localhost:3000");
const api = new URL(process.env.SMOKE_API_URL || "http://localhost:4000");
if (![frontend, api].every(url => ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("Use loopback-only frontend and API addresses for the composer smoke.");
}
const accountId = "79e33adf-672a-4792-bcd7-3a1de00d65f0";
const postId = "79e33adf-672a-4792-bcd7-3a1de00d65f1";
const localId = "79e33adf-672a-4792-bcd7-3a1de00d65f2";
const createdAt = "2026-01-01T00:00:00.000Z";
const author = { id: accountId, firstName: "Demo", lastName: "Tester" };
const saved = { id: localId, slug: "saved", name: "A saved place", country: null, summary: null, subtitle: null, attribution: null, tags: [] };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwnvkfAALOAcwsi6irAAAAAElFTkSuQmCC", "base64");
const post = { id: postId, title: "A synthetic story", content: "Fixture only #hiking", tags: ["hiking"], author, destination: null, createdAt, updatedAt: createdAt, likeCount: 0, image: null };
const requests = { posts: [], uploads: [], edits: [] };
const unexpected = [];
let releaseOld;
let finishOld;
const oldCanReply = new Promise(resolve => { releaseOld = resolve; });
const oldHasReplied = new Promise(resolve => { finishOld = resolve; });

const browser = await playwright.chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) });
try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.route("**/*", async route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === frontend.origin) return route.continue();
        if (url.origin !== api.origin) return route.abort();
        const headers = {
            "access-control-allow-origin": frontend.origin,
            "access-control-allow-credentials": "true",
            "access-control-allow-headers": "authorization, content-type, x-request-id",
            "access-control-allow-methods": "GET, POST, PUT, PATCH, OPTIONS",
        };
        const method = request.method();
        const path = url.pathname;
        if (method === "OPTIONS") return route.fulfill({ status: 204, headers });
        const ok = (data, status = 200) => route.fulfill({ status, headers, json: { success: true, code: "SUCCESS", message: "Success", data } });
        const fail = (status, code, message) => route.fulfill({ status, headers, json: { success: false, code, message, data: null } });
        if (path === "/api/auth/token/refresh") return ok({ accessToken: "synthetic-test-value" });
        if (path === "/fixture.png") return route.fulfill({ status: 200, headers, contentType: "image/png", body: png });
        if (request.headers().authorization !== "Bearer synthetic-test-value") {
            unexpected.push("Missing session header for " + path);
            return fail(401, "AUTH_TOKEN_REQUIRED", "Synthetic session required.");
        }
        if (path === "/api/auth/me") return ok({ user: { ...author, email: "fixture@example.test", status: "ACTIVE", emailVerified: true }, session: {} });
        if (path === "/api/destinations/" + localId) return ok(saved);
        if (path === "/api/destinations") return ok({ items: [saved], page: 1, pageSize: 30, total: 1 });
        if (path === "/api/places/search") {
            const q = url.searchParams.get("q");
            if (q === "old location") await oldCanReply;
            await ok({ items: [{ placeId: q === "new location" ? "selected_fixture_42" : "stale_fixture_7",
                name: q === "new location" ? "New place fixture" : "Stale place fixture", subtitle: "Toronto", attribution: "Synthetic map credit" }] }).catch(() => {});
            if (q === "old location") finishOld();
            return;
        }
        if (path === "/api/posts" && method === "POST") {
            requests.posts.push(request.postDataJSON());
            return ok(post, 201);
        }
        if (path.endsWith("/image") && method === "PUT") {
            requests.uploads.push({ path, mimeType: request.headers()["content-type"], bytes: request.postDataBuffer().toString("latin1") });
            if (requests.uploads.length === 1) return fail(503, "IMAGE_UNAVAILABLE", "Synthetic storage interruption.");
            post.image = { mimeType: "image/png", size: png.length };
            return ok({ postId, image: post.image });
        }
        if (method === "PATCH" && path === "/api/posts/" + postId) {
            const body = request.postDataJSON();
            requests.edits.push(body);
            post.content = body.content;
            post.tags = [];
            return ok(post);
        }
        if (method === "GET" && path === "/api/posts/" + postId) return ok(post);
        if (method === "GET" && path === "/api/posts/" + postId + "/image-url") return ok({ url: api.origin + "/fixture.png", expiresAt: "2099-01-01T00:00:00.000Z" });
        if (path.endsWith("/comments")) return ok({ items: [], page: 1, pageSize: 20, total: 0 });
        if (path.endsWith("/like")) return ok({ postId, liked: false });
        if (path.endsWith("/bookmark")) return ok({ postId, bookmarked: false });
        if (path === "/api/user/me/bookmarks") return ok({ items: [], page: 1, pageSize: 20, total: 0 });
        unexpected.push(method + " " + path);
        return fail(404, "TEST_ROUTE_NOT_FOUND", "Unhandled fixture route.");
    });

    const page = await context.newPage();
    await page.goto(new URL("/posts/new?destination=" + localId, frontend).href);
    await page.getByLabel("Title", { exact: true }).fill(post.title);
    await page.getByRole("textbox", { name: /^Story/ }).fill(post.content);
    const search = page.getByLabel("Find a destination");
    const oldSent = page.waitForRequest(request => new URL(request.url()).searchParams.get("q") === "old location");
    await search.fill("old location");
    await oldSent;
    await search.fill("new location");
    await page.getByRole("button", { name: /New place fixture/ }).click();
    releaseOld();
    await oldHasReplied;
    assert.equal(await page.getByText("Stale place fixture").count(), 0);
    await search.fill("");
    await page.locator('input[type="file"]').setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "Publish post" }).click();
    await page.getByRole("alert").filter({ hasText: "Your story was saved" }).waitFor();
    assert.deepEqual(requests.posts, [{ title: post.title, content: post.content, tags: [], placeId: "selected_fixture_42" }]);
    assert.equal(requests.uploads.length, 1);
    await page.getByRole("button", { name: "Retry photo upload" }).click();
    await page.waitForURL("**/posts/" + postId);
    await page.getByRole("heading", { name: post.title }).waitFor();
    await page.waitForFunction(() => Boolean(document.querySelector("img.story-photo")?.naturalWidth));
    assert.equal(requests.posts.length, 1, "upload retry must not publish another post");
    assert.equal(requests.uploads.length, 2);
    for (const upload of requests.uploads) {
        assert.equal(upload.path, "/api/posts/" + postId + "/image");
        assert.match(upload.mimeType, /^multipart\/form-data; boundary=/);
        assert.match(upload.bytes, /name="file"; filename="fixture\.png"/);
    }
    await page.getByRole("link", { name: "Edit", exact: true }).click();
    const hiking = page.getByRole("checkbox", { name: "hiking" });
    await hiking.waitFor();
    assert.equal(await hiking.isChecked(), false, "an extracted hashtag must not silently become an editable legacy category");
    await page.getByRole("textbox", { name: /^Story/ }).fill("Edited fixture without hashtag");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.waitForURL("**/posts/" + postId);
    await page.getByRole("article").getByText("Edited fixture without hashtag", { exact: true }).waitFor();
    assert.deepEqual(requests.edits, [{ title: post.title, content: "Edited fixture without hashtag" }], "untouched categories are left to the server");
    assert.deepEqual(unexpected, []);
    console.log("PASS: stale place search superseded, selected external ID retained (no local ID), failed multipart retry reused the single saved post, and editing removes a hashtag without promoting it into a category.");
} finally {
    releaseOld();
    await browser.close();
}
