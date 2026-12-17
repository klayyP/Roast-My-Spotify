import express from 'express';
import session from 'express-session';
import { PORT, authorizeUrl, createState, exchangeCode } from './spotifyAuth.js';

const clientId = process.env.SPOTIFY_CLIENT_ID ?? "";
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET ?? "";
const sessionSecret = process.env.SESSION_SECRET ?? "";

const queryParam = value => {
    return typeof value === "string" ? value : undefined;
}

if (!clientId || !clientSecret || !sessionSecret) {
    throw new Error("No environment variables found! Set SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SESSION_SECRET in .env");
}

// Express APP
const app = express();

app.use(express.json())

app.use(
    session({
        name: 'session',
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: false // <- remember to change to true in prod/deployment
        }
    })
)

app.get("/", (req, res) => {
    res
})

// Spotify Login
app.get("/login", (req, res) => {
    const state = createState();
    req.session.state = state
    res.redirect(authorizeUrl(clientId, state))
})

// Callback endpoint
app.get("/callback", async (req, res) => {
    const code = queryParam(req.query.code);
    const returnedState = queryParam(req.query.state);
    const error = queryParam(req.query.error);
    const expectedState = req.session.state
    delete req.session.state;

    if (error) {
        res.status(400).type("html").send(messagePage(`Authorization failed: ${error}`));
        return;
    }
    if (!code || !returnedState || returnedState !== expectedState) {
        res.status(400).type("html").send(messagePage("State mismatch. Sign in again."));
        return;
    }

    try {
        req.session.tokens = await exchangeCode(clientId, clientSecret, code);
        res.redirect("/");
    } catch (cause) {
        const message =
            cause instanceof Error ? cause.message : "Could not exchange the authorization code";
        res.status(500).type("html").send(messagePage(message));
    }
})

app.listen(PORT, "127.0.0.1", () => {
    console.log(`Listening on http://127.0.0.1:${PORT}`);
});