const express = require('express');
const cors = require('cors');
const youtubedl = require('yt-dlp-exec');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Simple Auth DB
const USERS_FILE = path.join(__dirname, 'users.json');
if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}

// Store active downloads for progress tracking
const activeDownloads = new Map();

// --- AUTH ENDPOINTS ---
app.post('/api/register', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const users = JSON.parse(fs.readFileSync(USERS_FILE));
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'User already exists' });
    }

    users.push({ email, password }); // In a real app, hash this password!
    fs.writeFileSync(USERS_FILE, JSON.stringify(users));
    
    res.json({ success: true, message: 'Registration successful' });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const users = JSON.parse(fs.readFileSync(USERS_FILE));
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        return res.status(400).json({ error: 'Invalid credentials' });
    }

    res.json({ success: true, email: user.email });
});
// ----------------------

// SSE endpoint for progress
app.get('/api/progress/:id', (req, res) => {
    const id = req.params.id;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendProgress = (data) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    activeDownloads.set(id, sendProgress);

    // Initial connection message
    sendProgress({ status: 'connected', progress: 0 });

    req.on('close', () => {
        activeDownloads.delete(id);
    });
});

// API endpoint to fetch video information
app.post('/api/info', async (req, res) => {
    const { url } = req.body;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        console.log(`Fetching info for: ${url}`);
        // Fetch metadata using yt-dlp-exec
        // --dump-json output format gives us a nice JSON object back
        const videoInfo = await youtubedl(url, {
            dumpSingleJson: true,
            noCheckCertificates: true,
            noWarnings: true,
            preferFreeFormats: true,
            addHeader: [
                'referer:youtube.com',
                'user-agent:Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            ]
        });

        // Extract relevant information
        const result = {
            title: videoInfo.title,
            thumbnail: videoInfo.thumbnail,
            duration: videoInfo.duration_string || videoInfo.duration,
            extractor: videoInfo.extractor, // e.g., 'youtube', 'tiktok'
            formats: { video: [], audio: [] }
        };

        const approxBaseSize = videoInfo.filesize_approx || videoInfo.filesize || (1024 * 1024 * 85);

        // We explicitly provide the 4 options to match the UI precisely
        result.formats.video = [
            {
                format_id: 'best[height<=1080]',
                resolution: '1080p',
                ext: 'mp4',
                note: 'High Definition',
                filesize: approxBaseSize
            },
            {
                format_id: 'best[height<=720]',
                resolution: '720p',
                ext: 'mp4',
                note: 'Standard Definition',
                filesize: approxBaseSize * 0.5
            },
            {
                format_id: 'best[height<=480]',
                resolution: '480p',
                ext: 'mp4',
                note: 'Low Quality',
                filesize: approxBaseSize * 0.25
            }
        ];

        result.formats.audio = [
            {
                format_id: 'bestaudio/best',
                resolution: '320kbps',
                ext: 'mp3',
                note: 'High Quality Audio',
                filesize: approxBaseSize * 0.1
            }
        ];

        res.json(result);
    } catch (error) {
        console.error('Error fetching video info:', error.message);
        res.status(500).json({ error: 'Failed to fetch video information. Please check the URL and try again.' });
    }
});

// API endpoint to prompt download
app.get('/api/download', async (req, res) => {
    const { url, format, id } = req.query;

    if (!url) {
        return res.status(400).send('URL is required');
    }

    try {
        console.log(`Downloading video from: ${url} (Format: ${format || 'best'})`);

        // Setup yt-dlp options
        const options = {
            format: format || 'best',
            noWarnings: true,
            preferFreeFormats: true,
            newline: true // Helpful for parsing progress streams
        };

        // Get the real download URL first to set the correct filename and content disposition
        const videoInfo = await youtubedl(url, {
            dumpSingleJson: true,
            format: options.format
        });

        const filename = `${videoInfo.title.replace(/[^a-zA-Z0-9 ]/g, '') || 'video'}.${videoInfo.ext || 'mp4'}`;

        res.header('Content-Disposition', `attachment; filename="${filename}"`);
        res.header('Content-Type', 'video/mp4'); // Adjust based on actual format if needed

        // Stream from yt-dlp to Express response
        const subprocess = youtubedl.exec(url, {
            ...options,
            o: '-' // Output to stdout
        });

        if (id) {
            subprocess.stderr.on('data', (data) => {
                const text = data.toString();
                if (activeDownloads.has(id)) {
                    // Match progress like "[download]  10.0% of ~12.3MiB"
                    const match = text.match(/\[download\]\s+([\d.]+)%/);
                    if (match) {
                        activeDownloads.get(id)({
                            status: 'downloading',
                            progress: parseFloat(match[1]),
                            text: text.trim()
                        });
                    }
                }
            });
        }

        subprocess.stdout.pipe(res);

        subprocess.on('close', (code) => {
            if (id && activeDownloads.has(id)) {
                activeDownloads.get(id)({ status: 'done', progress: 100 });
                activeDownloads.delete(id);
            }
            if (code !== 0) {
                console.error(`yt-dlp process exited with code ${code}`);
                if (!res.writableEnded) res.end();
            }
        });

        subprocess.on('error', (err) => {
            if (id && activeDownloads.has(id)) {
                activeDownloads.get(id)({ status: 'error', error: err.message });
                activeDownloads.delete(id);
            }
            console.error('yt-dlp stream error:', err);
            if (!res.writableEnded) res.end();
        });

    } catch (error) {
        console.error('Error downloading video:', error.message);
        if (!res.headersSent) {
            res.status(500).send('Failed to start download.');
        }
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`Open your browser and navigate to this address.`);
});
