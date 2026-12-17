import { randomBytes } from 'node:crypto';
import { URLSearchParams } from 'node:url';
import { Buffer } from 'node:buffer';

const AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const EXPIRY_MARGIN_MS = 60_000;

export const PORT = 3000;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;

const createState = () => {
    return randomBytes(16).toString("hex");
}

const authorizeUrl = (clientId, state) => {
    const params = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: REDIRECT_URI,
        state,
        scope: "user-top-read user-read-recently-played"
    })

    return `${AUTHORIZE_URL}?${params}`
}

// Handle the callback
const exchangeCode = async (clientId, clientSecret, code) => {
    const response = await postToken(clientId, clientSecret,  {
        grant_type: "authorization_code",
        code,
        redirect_uri: REDIRECT_URI,
    })
    if (!response.ok) throw new Error("Could not exchange the auth code!")

    const json = await response.json()
    if (!json.refresh_token) throw new Error("Spotify did not return a refresh token")
    return toTokens(json, json.refresh_token)
}

const toTokens = (response, refreshToken) => {
    return {
        accessToken: response.access_token,
        refreshToken,
        expiresAt: Date.now() + response.expires_in * 1000
    };
}

const postToken = (clientId, clientSecret, body) => {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64")
    return fetch(TOKEN_URL, {
        method: "POST",
        headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(body)
    })
}

// Get valid access token


export { createState, authorizeUrl, exchangeCode }