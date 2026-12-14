import { randomBytes } from 'node:crypto';
import { URLSearchParams } from 'node:url';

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
        response_code: "code",
        redirect_uri: REDIRECT_URI,
        state,
        scope: "user-top-read user-read-recently-played"
    })

    return `${AUTHORIZE_URL}?${params}`
}

const exchangeCode = async () => {
    return
}

export default { createState, authorizeUrl}