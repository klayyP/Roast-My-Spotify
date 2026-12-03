import express from 'express';
import session from 'express-session';

const distPath = `${import.meta.dirname}/../dist`

const app = express()

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
}))

// Spotify LOGIN
app.get('/api/auth/login', (req, res) => {
    const state = crypto.randomUUID()
    req.session.state = state

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: process.env.SPOTIFY_CLIENT_ID,
        scope: 'user-top-read user-read-recently-played',
        redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
        state,
    })
    res.redirect(`https://accounts.spotify.com/authorize?${params}`)
})

// Spotify OAuth Callback
app.get('/api/auth/callback', async (req, res) => {
    const { code, state, error } = req.query
    if (error) return res.redirect('/?error=' + encodeURIComponent(error))
    if (!state || state !== req.session.state) {
        return res.status(400).send('State mismatch')
    }

    const basic = Buffer.from(
        `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
    ).toString('base64')

    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${basic}`,
        },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
        }),
    })

    const tokens = await tokenRes.json()
    if (!tokenRes.ok) return res.status(400).json(tokens)

    req.session.tokens = {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + tokens.expires_in * 1000,
    }
    delete req.session.state

    res.redirect('/')
})

// Spotify Logout
app.get('/api/auth/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/'))
})

app.use(express.static(distPath))
app.get('/*splat', (_req, res) => res.sendFile('index.html', { root: distPath }))

app.listen(process.env.PORT ?? 3000, () => console.log('Server running!'))