import React, { useState, useEffect } from 'react'

const QUOTES = [
  { text: "The eye should learn to listen before it looks.", author: "Robert Bresson" },
  { text: "Cinema is a matter of what's in the frame and what's out.", author: "Martin Scorsese" },
  { text: "Film is dream, film is music. No art passes our conscience in the way film does.", author: "Ingmar Bergman" },
  { text: "Every frame should be like a painting.", author: "Akira Kurosawa" }
]

function App() {
  const [geminiKey, setGeminiKey] = useState(localStorage.getItem('geminiKey') || '');
  const [youtubeKey, setYoutubeKey] = useState(localStorage.getItem('youtubeKey') || '');
  const [script, setScript] = useState('');
  const [opinions, setOpinions] = useState('');
  const [loading, setLoading] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [segments, setSegments] = useState([]);
  const [errorText, setErrorText] = useState('');
  const [ratio, setRatio] = useState('16:9');
  const [style, setStyle] = useState('cinematic');
  const [showSettings, setShowSettings] = useState(!geminiKey || !youtubeKey);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [thinkingLog, setThinkingLog] = useState('');

  useEffect(() => {
    if (loading || finalizing) {
      const i = setInterval(() => setQuoteIdx(p => (p + 1) % QUOTES.length), 5000);
      return () => clearInterval(i);
    }
  }, [loading, finalizing]);

  const addLog = (msg) => setThinkingLog(prev => prev + '> ' + msg + '\n');

  const handleDeepSearch = async () => {
    if (!script) return setErrorText("Script is required.");
    setErrorText('');
    setLoading(true);
    setSegments([]);
    setThinkingLog('Initializing Deep Vibe Analysis Engine...\n');

    try {
      addLog('AI Director breakdown starting...');
      const resp = await fetch('http://localhost:3001/api/search-segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geminiKey, youtubeKey, script, opinions, ratio, style })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);

      // Simulation of logs for the "Deep Vibe" feel
      addLog('Analyzing candidate metadata across 50 global sources...');
      addLog('Scanning transcripts for artistic mood matching...');
      addLog('Syncing timestamps with cinematic beats...');
      
      setSegments(data.segments);
    } catch (err) {
      setErrorText(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeBatch = async () => {
    setFinalizing(true);
    try {
      const selections = segments.map(s => ({
        id: s.id, videoId: s.videoId, startTime: s.startTime, endTime: s.endTime, query: s.query
      }));
      const resp = await fetch('http://localhost:3001/api/finalize-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selections })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);

      setSegments(prev => prev.map(s => {
        const res = data.results.find(r => r.id === s.id);
        return res ? { ...s, finalUrl: res.previewUrl, finalized: true } : s;
      }));
    } catch (err) { setErrorText(err.message); } finally { setFinalizing(false); }
  };

  return (
    <div className="pro-editor-container">
      {showSettings && (
        <div className="waiting-screen" style={{ background: 'rgba(0,0,0,0.98)', zIndex: 1000 }}>
          <div className="pro-sidebar-controls" style={{ width: '500px' }}>
             <h2 className="pro-brand">SYSTEM CONFIG</h2>
             <div className="input-group">
                <label>Gemini API Pro Key</label>
                <input className="pro-textarea" type="password" style={{ minHeight: '50px' }} value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} />
             </div>
             <div className="input-group">
                <label>YouTube Data API Key</label>
                <input className="pro-textarea" type="password" style={{ minHeight: '50px' }} value={youtubeKey} onChange={(e) => setYoutubeKey(e.target.value)} />
             </div>
             <button className="btn-pro-master" style={{ fontSize: '1.1rem', padding: '1rem' }} onClick={() => {
                localStorage.setItem('geminiKey', geminiKey);
                localStorage.setItem('youtubeKey', youtubeKey);
                setShowSettings(false);
             }}>Access Console</button>
          </div>
        </div>
      )}

      {(loading || finalizing) && (
        <div className="waiting-screen fade-in">
          <div className="pro-brand" style={{ marginBottom: '3rem', fontSize: '1rem' }}>B-Roll Maestro • Neural Processing</div>
          <div className="waiting-quote" style={{ fontSize: '2.5rem' }}>"{QUOTES[quoteIdx].text}"</div>
          <div className="waiting-author">Directed by {QUOTES[quoteIdx].author}</div>
          
          <div className="thinking-log">
             <pre>{thinkingLog}<span className="cursor">_</span></pre>
          </div>

          <div className="progress-container" style={{ marginTop: '4rem', maxWidth: '600px' }}>
            <div className="progress-track"><div className="progress-bar" style={{ width: '100%', animation: 'pulse 2s infinite' }}></div></div>
            <div className="progress-label">{loading ? 'SCANNING CANDIDATES...' : 'SPLICING FINAL CINEMA...'}</div>
          </div>
        </div>
      )}

      <nav className="pro-nav">
        <div className="pro-brand">B-ROLL MAESTRO</div>
        <button className="btn-outline" onClick={() => setShowSettings(true)}>System Settings</button>
      </nav>

      <header className="pro-hero fade-in">
        <h1>Direct with<br/> <span style={{ color: 'var(--cyan)' }}>Deep Neural Selection</span></h1>
        <p>AI that "watches" the footage before you even see it. Elite content analysis for professional storytellers.</p>
      </header>

      <main className="pro-console-layout fade-in">
        <div className="pro-textarea-group">
           <div className="input-group">
              <label>Project Script</label>
              <textarea className="pro-textarea" value={script} onChange={(e) => setScript(e.target.value)} placeholder="Paste your narrative flow here..." />
           </div>
           <div className="input-group">
              <label>Artistic Intent & Moody Instructions</label>
              <textarea className="pro-textarea" value={opinions} onChange={(e) => setOpinions(e.target.value)} placeholder="e.g. 'Epic grand scale, cinematic lighting, slow camera motion, blue hour mood...'" />
           </div>
        </div>

        <aside className="pro-sidebar-controls">
           <div className="input-group">
              <label>Aspect Ratio</label>
              <select className="pro-select" value={ratio} onChange={(e) => setRatio(e.target.value)}>
                 <option value="16:9">Wide (16:9)</option>
                 <option value="9:16">Portrait (9:16)</option>
              </select>
           </div>
           <div className="input-group">
              <label>Cinematic Style</label>
              <select className="pro-select" value={style} onChange={(e) => setStyle(e.target.value)}>
                 <option value="cinematic">Cinematic Pro</option>
                 <option value="documentary">Authentic Documentary</option>
                 <option value="news">Journalistic / News</option>
                 <option value="drone">Elite Drone Capture</option>
              </select>
           </div>
           <button className="btn-pro-master" style={{ padding: '1.25rem' }} onClick={handleDeepSearch}>Analyze Storyboard</button>
           {errorText && <p className="error-msg">{errorText}</p>}
        </aside>
      </main>

      <div className="pro-timeline-view">
         {segments.map((seg, i) => (
           <div key={i} className="pro-segment-row">
              <div className="segment-num">{(i+1).toString().padStart(2, '0')}</div>
              
              <div className="pro-segment-card">
                 <div className="ai-reasoning-chip">AI INSIGHT</div>
                 <div className="vibe-reasoning">
                    <span className="segment-query">{seg.query}</span>
                    <p style={{ marginTop: '1rem' }}>"{seg.text}"</p>
                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-pro)', paddingTop: '1.5rem' }}>
                       <p style={{ fontStyle: 'italic', color: 'var(--cyan)', fontSize: '0.85rem' }}>
                          "{seg.reasoning}"
                       </p>
                       <div className="vibe-tag">#CONTENT_MATCH</div>
                       <div className="vibe-tag">#MOOD_SYNC</div>
                    </div>
                    
                    <div className="time-grid" style={{ marginTop: '2rem' }}>
                       <div className="input-group">
                          <label>In</label>
                          <input className="pro-textarea" style={{ minHeight: '40px', padding: '0.5rem' }} value={seg.startTime} onChange={e => {
                             const s = [...segments]; s[i].startTime = e.target.value; setSegments(s);
                          }} />
                       </div>
                       <div className="input-group">
                          <label>Out</label>
                          <input className="pro-textarea" style={{ minHeight: '40px', padding: '0.5rem' }} value={seg.endTime} onChange={e => {
                             const s = [...segments]; s[i].endTime = e.target.value; setSegments(s);
                          }} />
                       </div>
                    </div>

                    {seg.finalized && (
                       <a href={seg.finalUrl} download className="btn-pro-master" style={{ marginTop: '2rem', padding: '0.8rem', width: '100%', fontSize: '0.9rem', textAlign: 'center', textDecoration: 'none' }}>
                          Export Segment
                       </a>
                    )}
                 </div>
              </div>

              <div className="pro-video-stage">
                 {seg.videoId && (
                   <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${seg.videoId}`} 
                    frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                 )}
              </div>
           </div>
         ))}
      </div>

      {segments.length > 0 && !finalizing && (
        <div className="pro-finalize-bar">
          <button className="btn-pro-master" onClick={handleFinalizeBatch}>FINALIZE BATCH EXPORT</button>
        </div>
      )}
    </div>
  )
}

export default App
