import express from 'express';
import session from 'express-session';
import { PORT, authorizeUrl, createState } from './spotifyAuth.js';

const clientId = process.env.SPOTIFY_CLIENT_ID ?? "";
const clientSecret = process.env.SPOTIFY_CLIENT_SECRET ?? "";
const sessionSecret = process.env.SESSION_SECRET ?? "";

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

// Spotify Login
app.get("/login", (req, res) => {
    const state = createState();
    req.session.state = state
    res.redirect(authorizeUrl(clientId, state))
})

app.listen(PORT, "127.0.0.1", () => {
    app.listen(PORT, "127.0.0.1", () => {
        console.log(`Listening on http://127.0.0.1:${PORT}`);
    });
})