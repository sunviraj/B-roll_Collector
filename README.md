# 🎬 B-Roll Maestro (B-Roll Collector)

> **Direct with Deep Neural Selection.** An AI-powered storyboard breakdown and automated B-roll harvesting engine designed for elite content creators and professional storytellers.

B-Roll Maestro uses Google Gemini Pro and YouTube Data API to scan, search, verify transcripts, vibe-match, and automatically download relevant creative commons footage. It cuts out the tedious process of searching, trimming, and downloading assets by doing it all through an elegant visual console.

---

## 🌟 Key Features

*   **AI Storyboard Breakdown:** Inputs your script/narrative flow and uses Google Gemini to automatically break it down into chronological visual prompts (search queries).
*   **Deep Vibe & Transcript Matching:** Searches for Creative Commons videos, extracts their transcripts automatically, and runs a semantic comparison with Gemini to select the winner based on visual intent, lighting, and pacing.
*   **Segment Editing & Previews:** Preview segments in an embedded player, with fine-grained control to tweak in/out timestamps.
*   **Automated Harvesting:** One-click batch export that uses `yt-dlp` to download the specific sub-sections of videos directly to your local workspace.
*   **Presets:** Built-in options for aspect ratios (Wide 16:9, Portrait 9:16) and cinematic styles (Cinematic Pro, Authentic Documentary, Journalistic/News, Elite Drone).

---

## 🏗️ Architecture

The project is structured as a monorepo consisting of:
*   **Frontend (`/frontend`):** A modern React + Vite single-page application styled with a premium dark-themed, glassmorphic layout.
*   **Backend (`/backend`):** A Node.js Express server that orchestrates the Gemini API, YouTube Search API, transcript scraping, and runs the command line shell interface to trigger `yt-dlp`.

---

## 🛠️ Prerequisites

To run this application, you must install the following tools and ensure they are added to your system's Environment Variables (`PATH`):

1.  **Node.js** (v18 or higher)
2.  **yt-dlp** - [Download yt-dlp](https://github.com/yt-dlp/yt-dlp)
3.  **FFmpeg** - Required by `yt-dlp` to merge high-quality video and audio tracks. [Download FFmpeg](https://ffmpeg.org/download.html)

---

## 🚀 Getting Started

### 1. Setup API Keys
Before running the application, make sure you have:
*   A **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))
*   A **YouTube Data API v3 Key** (from [Google Cloud Console](https://console.cloud.google.com/))

You can either enter these keys in the UI's System Settings popup (saved locally in your browser's localStorage) or save them in a `.env` file in the `/backend` directory:

```env
GEMINI_API_KEY=your_gemini_key_here
YOUTUBE_API_KEY=your_youtube_key_here
```

### 2. Quick Start (Windows)
We have included a convenient batch file to launch both the frontend and backend in separate terminal windows:
*   Double-click or run `start.bat` in your root directory.

### 3. Manual Start

If you prefer to start the services manually, open two terminal windows:

#### Start Backend
```bash
cd backend
npm install
npm start
```
*The backend server runs on `http://localhost:3001`*

#### Start Frontend
```bash
cd frontend
npm install
npm run dev
```
*The frontend application runs on `http://localhost:5173`*

---

## 📖 How it Works Under the Hood

1.  **Script Parsing:** Gemini analyses your script and extracts key events as visual prompts.
2.  **Broad YouTube Search:** The backend calls the YouTube API with the search term + style modifiers (e.g. `cinematic`, `portrait`) and filters for Creative Commons licensed videos.
3.  **Transcript Extraction:** The backend fetches the webpage of each candidate and parses the native closed caption track XML to extract timestamped dialogue/captions.
4.  **Vibe Selection:** Gemini is prompted with the style guidelines and transcripts of the top candidates. It evaluates which video's contents match the narrative beat, picks the absolute best video, provides its logic, and extracts the ideal start/end time code window.
5.  **Clipping & Fetching:** When you hit **Finalize Batch Export**, the backend commands `yt-dlp` to selectively download only the specified time segment (`--download-sections`), outputting the `.mp4` directly into your `/b-roll_downloads` folder.
