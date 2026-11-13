# Registration and Gmail verification

This implements the email-verification option, superseding the earlier development
plan's decision to defer email verification. Existing login, refresh and me checks
continue to require ACTIVE users with emailVerified=true.

## Setup

1. Enable Google 2-Step Verification and create an App Password:
   https://myaccount.google.com/apppasswords
2. Set GMAIL_USER, GMAIL_APP_PASSWORD and MAIL_FROM_NAME in backend/.env or backend/.env.local.
   Use the 16-character app password, not the Google account login password.
   FRONTEND_ORIGIN controls verification links and must use HTTPS in production.
3. From backend, apply the committed migration to the intended database:
   `npx prisma migrate deploy --config ./prisma7.config.ts`
4. Generate the client: `npm run db:generate`.
5. Start the backend: `npm run dev`.

Both the application scripts and Prisma config load .env and .env.local. Local values override .env; existing process environment variables take priority.

No migration is automatically applied at startup. No real credentials belong in Git.
This implementation does not send mail during startup or client generation.

## Endpoints

All responses use the existing success/code/message/data envelope.
All three endpoints accept JSON; they do not require an access token.
Requests with an Origin header must match FRONTEND_ORIGIN.

### POST /api/auth/register

Body:
```json
{"email":"person@example.com","password":"a-long-password","firstName":"Alex","lastName":"Chen"}
```

201 data: { user: { id, email, status, emailVerified }, verificationRequired: true }.
Passwords are 8–128 characters. Names are trimmed, 1–100 characters.
Email is trimmed, at most 320 characters, normalized to lowercase for uniqueness.
The client cannot set status, emailVerified or roles.
Duplicate email: 409 AUTH_EMAIL_ALREADY_EXISTS.
User and hashed verification token are committed before sending.
SMTP failure: 503 MAIL_DELIVERY_FAILED. The pending account is retained.
Wait at least 60 seconds, then use resend; do not register it again.

### POST /api/auth/verify-email

Body: { "token": "<raw token from the email URL>" }.
200 data: { result: "EMAIL_VERIFIED" }.
Invalid, expired, consumed, or ineligible account: 400 AUTH_EMAIL_VERIFICATION_INVALID.
Tokens expire after 20 minutes. Successful verification atomically activates the
user and consumes all outstanding verification tokens. It does not log the user in.
Disabled users cannot be activated by an email link.

### POST /api/auth/resend-verification

Body: { "email": "person@example.com" }.
202 data: { result: "VERIFICATION_EMAIL_REQUESTED" }.
The response is the same for unknown, verified, disabled and cooldown accounts.
A response means the request was handled, not proof of delivery.
Eligible accounts can receive at most one new token per 60 seconds.
SMTP failure for an eligible account: 503 MAIL_DELIVERY_FAILED.
Previously issued links remain valid until expiry or successful verification.

## Limits and errors

Registration and resend each allow 5 requests per IP per 15 minutes.
Verification allows 20 per IP per 15 minutes.
These IP limiters are in-memory per process, not a cluster-wide quota.
The per-account resend cooldown is serialized through PostgreSQL.
Invalid inputs return 400 VALIDATION_ERROR; rate limits return 429 AUTH_RATE_LIMITED.
Only the controlled mail error is exposed as 503; SMTP credentials/details are not
returned or logged. Successful SMTP acceptance is not a guarantee of inbox delivery.

## Frontend contract (not implemented in this backend change)

Email points to FRONTEND_ORIGIN/verify-email?token=...
Implement a /verify-email page that reads this token and sends the JSON POST above.
Prefer an explicit confirmation button; a GET/link preview must not activate users.
Do not log the token or send it to analytics; remove it from the browser URL after use.
Show a link to login on success, and offer resend on invalid/expired links.
For register/resend/verify requests use auth:false and skipAuthRefresh:true.
The current repository does not yet contain that frontend page; until it is added,
clicking the email link does not complete verification.

## Implementation notes

- Gmail SMTP uses smtp.gmail.com:465 over TLS.
- Tokens use 32 random bytes; only SHA256 hashes are stored.
- Mail is sent after database transactions, without a queue.
- Failed sends leave the pending account/token available for retry.
- Gmail credentials are currently required when auth routes import the mail service.
- No test routes, test scripts, test files or automatic email sends were added.
