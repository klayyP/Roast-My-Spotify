Spotify Authorization Code Flow (server-side) — atomic steps
Source: Spotify “Authorize users from a server” (use PKCE instead if the client can’t safely store a secret).
 1. Choose auth flow — Use Authorization Code flow for a backend that can keep SPOTIFY_CLIENT_SECRET private; this enables token refresh between sessions.
 2. Create/configure Spotify app — In the Spotify Developer Dashboard, create/select the app (owner can use it immediately; other users must be allowlisted under User Management as applicable).
 3. Register redirect URI — Add the exact callback URI (e.g., http://127.0.0.1:3000/callback); it must match exactly (scheme, host, port, path).
 4. Collect credentials — Copy the app’s Client ID and Client Secret from the Dashboard (secret is server-only, not a user password).
 5. Configure environment secrets — Store SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SESSION_SECRET in .env (never hardcode/commit secrets).
 6. Define auth constants/types — Set AUTHORIZE_URL, TOKEN_URL, REDIRECT_URI, expiry margin, and types for token response/session tokens (accessToken, refreshToken, expiresAt).
 7. Set up server session storage — Add session middleware/cookie settings (httpOnly, sameSite, secure per environment) to persist state and tokens across the Spotify redirect.
 8. Decide scopes (permissions) — Pick only needed scopes; for this project you’ll likely need user-top-read (top artists/tracks) and/or user-read-recently-played (recent tracks). (The doc example uses no scopes.)
 9. Generate CSRF state — Create a cryptographically random state value for each login attempt and store it in the session.
10. Build authorization URL — Construct https://accounts.spotify.com/authorize with client_id, response_type=code, redirect_uri, state, and scope (if any).
11. Implement /login (start auth) — On login request, save state in session and redirect the browser to the Spotify authorization URL.
12. User authorizes at Spotify — User signs in/consents; Spotify redirects back to your callback with code and state (or error).
13. Implement /callback (receive response) — Read code, state, and error from query params; remove the stored session state immediately after reading (single-use).
14. Validate callback — If error exists, or code/state is missing/mismatched, stop the flow (reject request) and prompt sign-in again.
15. Exchange code for tokens — POST to Spotify token endpoint with grant_type=authorization_code, code, redirect_uri, and Authorization: Basic base64(client_id:client_secret).
16. Persist tokens — Parse token response; store access_token, refresh_token, and computed expiry time (expires_in) in the server session; redirect to app home.
17. Get valid access token (pre-API guard) — Before each Spotify API call, return the stored access token if still valid (with a small expiry margin); otherwise refresh it.
18. Refresh access token — POST grant_type=refresh_token with the stored refresh token; update access token/expiry and replace refresh token only if Spotify returns a new one.
19. Handle refresh failures — invalid_grant: clear tokens and require re-login; invalid_client: credentials/config error (don’t clear tokens); transient errors (429/5xx/network): keep tokens and retry later.
20. Call Spotify Web API — Make requests (e.g., GET https://api.spotify.com/v1/me, top tracks/artists, recently played) with Authorization: Bearer <access_token>.
21. Handle expired/invalid access token (401) — On 401, attempt one refresh + retry; if it still fails, clear tokens and require re-login.
22. Implement /logout (app sign-out) — Destroy the server session and clear the session cookie. (This signs out of your app only; it doesn’t sign the user out of Spotify or revoke consent.)