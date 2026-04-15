import { useState, useRef } from 'react';

// Use window.pdfjsLib from CDN script in index.html
// This avoids bundling issues with Vite/Rollup entirely.

export default function SetupView({ onStart }) {
    const [name, setName] = useState('');
    const [mode, setMode] = useState('resume'); // 'resume' or 'practice'
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [fileName, setFileName] = useState('');
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFileName(file.name);
            setError('');
        } else {
            setFileName('');
        }
    };

    const parseResume = async (file) => {
        try {
            if (file.type === 'text/plain') {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = e => resolve(e.target.result);
                    reader.onerror = e => reject(e);
                    reader.readAsText(file);
                });
            } else if (file.type === 'application/pdf') {
                const arrayBuffer = await file.arrayBuffer();

                // Use global pdfjsLib
                if (!window.pdfjsLib) {
                    throw new Error("PDF Library not loaded. Please refresh.");
                }

                const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
                const pdf = await loadingTask.promise;

                let fullText = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' '); // Using space to join
                    fullText += pageText + '\n';
                }

                // Basic cleanup
                fullText = fullText.replace(/\s+/g, ' ').trim();

                // Remove non-printable characters and extra spaces
                fullText = fullText.replace(/[^\x20-\x7E\n]/g, '');

                if (fullText.length < 20) {
                    throw new Error("Resume appears empty or unreadable (could be an image-only PDF).");
                }

                return fullText;
            } else {
                throw new Error("Unsupported file type. Please upload PDF or TXT.");
            }
        } catch (err) {
            console.error("PDF/TXT Parse Error:", err);
            throw new Error(err.message || "Failed to read file.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const file = fileInputRef.current?.files[0];

        if (!name || (mode === 'resume' && !file)) {
            setError('Please fill in all required fields.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            let text = '';
            if (mode === 'resume' && file) {
                text = await parseResume(file);
            }
            // Simulate shorter delay for ux
            await new Promise(r => setTimeout(r, 600));
            onStart({ name, resumeText: text, mode });
        } catch (err) {
            console.error(err);
            setError(err.message || 'Failed to parse resume.');
            setLoading(false);
        }
    };

    return (
        <section className="setup-view">
            <div className="setup-card">
                {/* BRAND SIDE */}
                <div className="setup-brand">
                    <div>
                        <div className="brand-logo">Verna<span className="highlight">Hire</span></div>
                        <div style={{ opacity: 0.7, marginTop: '0.5rem', letterSpacing: '1px', textTransform: 'uppercase' }}>Intelligent Hiring Platform</div>
                    </div>

                    <div className="brand-quote">
                        "Unlock your true potential with AI-driven skill assessment."
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', opacity: 0.6 }}>
                        <div><i className="fa-solid fa-check-circle"></i> AI Analysis</div>
                        <div><i className="fa-solid fa-check-circle"></i> Fair Grading</div>
                        <div><i className="fa-solid fa-check-circle"></i> Instant Feedback</div>
                    </div>
                </div>

                {/* FORM SIDE */}
                <div className="setup-form-container">
                    <h1 className="form-title">Candidate Registration</h1>
                    <p className="form-subtitle">Please enter your details to begin the assessment.</p>

                    <form onSubmit={handleSubmit}>
                        <div style={{ marginBottom: '2rem' }}>
                            <label className="big-label">Full Name</label>
                            <input
                                type="text"
                                className="big-input"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                autoFocus
                            />
                        </div>

                        <div style={{ marginBottom: '2rem' }}>
                            <label className="big-label">Interview Mode</label>
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                <label style={{ flex: '1 1 250px', padding: '1rem', border: mode === 'resume' ? '2px solid var(--primary)' : '2px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: 'pointer', background: mode === 'resume' ? 'rgba(8, 145, 178, 0.1)' : 'transparent', display: 'block' }}>
                                    <input type="radio" name="mode" value="resume" checked={mode === 'resume'} onChange={() => setMode('resume')} style={{ display: 'none' }} />
                                    <h4 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><i className="fa-solid fa-file-pdf"></i> Resume-Based Mode</h4>
                                    <p style={{ fontSize: '0.85rem', opacity: 0.7, margin: 0 }}>Questions generated from your skills</p>
                                </label>
                                <label style={{ flex: '1 1 250px', padding: '1rem', border: mode === 'practice' ? '2px solid var(--primary)' : '2px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: 'pointer', background: mode === 'practice' ? 'rgba(8, 145, 178, 0.1)' : 'transparent', display: 'block' }}>
                                    <input type="radio" name="mode" value="practice" checked={mode === 'practice'} onChange={() => setMode('practice')} style={{ display: 'none' }} />
                                    <h4 style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><i className="fa-solid fa-laptop-code"></i> Normal Practice Mode</h4>
                                    <p style={{ fontSize: '0.85rem', opacity: 0.7, margin: 0 }}>General aptitude & technical practice</p>
                                </label>
                            </div>
                        </div>

                        {mode === 'resume' && (
                            <div style={{ marginBottom: '2rem' }}>
                                <label className="big-label">Upload Resume</label>
                                <div
                                    className={`file-drop-large ${fileName ? 'active' : ''}`}
                                    onClick={() => fileInputRef.current.click()}
                                >
                                    <input
                                        type="file"
                                        accept=".pdf,.txt"
                                        ref={fileInputRef}
                                        onChange={handleFileChange}
                                        style={{ display: 'none' }}
                                    />
                                    {fileName ? (
                                        <>
                                            <i className="fa-solid fa-file-circle-check fa-3x" style={{ color: 'var(--success)' }}></i>
                                            <div style={{ fontSize: '1.2rem', color: 'white' }}>{fileName}</div>
                                            <div style={{ fontSize: '0.9rem', opacity: 0.6 }}>Click to change</div>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fa-solid fa-cloud-arrow-up fa-3x" style={{ opacity: 0.5 }}></i>
                                            <div style={{ fontSize: '1.1rem', opacity: 0.8 }}>Drag & drop or click to upload PDF</div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {error && <div style={{ color: 'var(--danger)', background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}

                        <button type="submit" className="submit-btn-large" disabled={loading}>
                            {loading ? <><i className="fa-solid fa-circle-notch fa-spin"></i> Processing...</> : 'Proceed to Assessment'}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}
