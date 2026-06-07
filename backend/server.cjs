require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { google } = require('googleapis');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;
const DOWNLOAD_DIR = path.join(__dirname, '..', 'b-roll_downloads');

if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

app.use('/previews', express.static(DOWNLOAD_DIR));

/**
 * Simple Native YouTube Transcript Fetcher
 */
async function getTranscript(videoId) {
    try {
        const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`);
        const html = await response.text();
        const split = html.split('"captions":');
        if (split.length <= 1) return null;
        const captionsPart = split[1].split(',"videoDetails"')[0];
        const captions = JSON.parse(captionsPart);
        const tracks = captions.playerCaptionsTracklistRenderer.captionTracks;
        if (!tracks || tracks.length === 0) return null;
        const trackUrl = tracks[0].baseUrl;
        const xmlResponse = await fetch(trackUrl);
        const xml = await xmlResponse.text();
        const regex = /<text start="([\d.]+)" dur="[\d.]+">([^<]+)<\/text>/g;
        let match;
        const results = [];
        while ((match = regex.exec(xml)) !== null) {
            results.push({
                offset: parseFloat(match[1]),
                text: match[2].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
            });
        }
        return results;
    } catch (e) { return null; }
}

const runCommand = (command) => {
    return new Promise((resolve, reject) => {
        exec(command, (error, stdout, stderr) => {
            if (error) return reject(error);
            resolve(stdout);
        });
    });
};

/**
 * AI Artistic Intelligence: Deep Search & Vibe Matching
 */
app.post('/api/search-segments', async (req, res) => {
    try {
        const { script, opinions, ratio, style } = req.body;
        const geminiKey = req.body.geminiKey || process.env.GEMINI_API_KEY;
        const youtubeKey = req.body.youtubeKey || process.env.YOUTUBE_API_KEY;
        
        if (!script || !geminiKey) return res.status(400).json({ error: 'Missing script or API key.' });

        const genAI = new GoogleGenerativeAI(geminiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
        const youtube = google.youtube({ version: 'v3', auth: youtubeKey });

        console.log("AI is breaking down script into cinematic segments...");
        const breakdownPrompt = `You are a world-class film editor. Break this script into chronological B-roll segments.
Style: ${style || 'cinematic'}. Ratio: ${ratio || '16:9'}. Intent: "${opinions || 'None'}".
Respond ONLY with a JSON array: [{"text": "script sentence", "query": "search query"}]. No markdown.
Script: ${script}`;

        const breakdownResult = await model.generateContent(breakdownPrompt);
        const segments = JSON.parse(breakdownResult.response.text().trim().replace(/```json/g, '').replace(/```/g, ''));

        // Process segments with DEEP VIBE matching
        const enrichedSegments = await Promise.all(segments.map(async (seg, idx) => {
            console.log(`Deep Analysis for Segment ${idx+1}: "${seg.query}"`);
            const ytResponse = await youtube.search.list({
                part: 'snippet', 
                q: `${seg.query} ${style || ''} ${ratio === '9:16' ? 'portrait' : 'horizontal'}`, 
                type: 'video', 
                maxResults: 6, 
                videoLicense: 'creativeCommon'
            });

            const candidates = await Promise.all(ytResponse.data.items.slice(0, 5).map(async item => {
                const transcript = await getTranscript(item.id.videoId);
                return {
                    videoId: item.id.videoId,
                    title: item.snippet.title,
                    thumbnail: item.snippet.thumbnails.high.url,
                    transcript: transcript ? transcript.map(t => `[${t.offset}s]: ${t.text}`).join('\n').substring(0, 3000) : 'No transcript'
                };
            }));

            // Let Gemini pick the winner based on "Vibe"
            const vibePrompt = `Topic: "${seg.query}". Style context: ${style}. User Artistic Opinions: "${opinions}".
I have 5 candidate videos. Analyze their content and pick the ONE that best matches the "vibe" and "visual intent".
Return ONLY a JSON object: {"videoId": "...", "reasoning": "short expert explanation", "start": "HH:MM:SS", "end": "HH:MM:SS"}.

Candidates:
${candidates.map((c, i) => `[ID ${i}]: ${c.title}\nContent:\n${c.transcript}`).join('\n\n')}`;

            try {
                const vibeResult = await model.generateContent(vibePrompt);
                const vibeData = JSON.parse(vibeResult.response.text().trim().replace(/```json/g, '').replace(/```/g, ''));
                
                // Find matching candidate metadata
                const winnerMetadata = candidates.find(c => c.videoId === vibeData.videoId) || candidates[0];

                return {
                    ...seg,
                    id: idx,
                    videoId: vibeData.videoId,
                    thumbnail: winnerMetadata.thumbnail,
                    title: winnerMetadata.title,
                    reasoning: vibeData.reasoning,
                    startTime: vibeData.start,
                    endTime: vibeData.end,
                    options: candidates.slice(0, 3) // Give some alternatives for manual swap
                };
            } catch (e) {
                console.error(`Vibe analysis failed for segment ${idx}, fallback to top result.`);
                return { 
                    ...seg, id: idx, videoId: candidates[0].videoId, thumbnail: candidates[0].thumbnail, title: candidates[0].title,
                    reasoning: "Top search result (Deep analysis fallback).", startTime: "00:00:00", endTime: "00:00:05", options: candidates.slice(0, 3)
                };
            }
        }));

        res.json({ success: true, segments: enrichedSegments });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/finalize-project', async (req, res) => {
    try {
        const { selections } = req.body;
        const results = [];
        for (const sel of selections) {
            const filename = `final_${sel.id}_${Date.now()}.mp4`;
            const outputFilename = path.join(DOWNLOAD_DIR, filename);
            const dlCommand = `yt-dlp -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]" --download-sections "*${sel.startTime}-${sel.endTime}" "https://www.youtube.com/watch?v=${sel.videoId}" -o "${outputFilename}"`;
            try {
                await runCommand(dlCommand);
                results.push({ id: sel.id, previewUrl: `http://localhost:${PORT}/previews/${filename}`, filename, success: true });
            } catch(e) { results.push({ id: sel.id, success: false, error: e.message }); }
        }
        res.json({ success: true, results });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
