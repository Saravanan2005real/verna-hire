import { useState, useEffect, useRef } from 'react';

export default function InterviewView({ candidate, apiKey, onEnd }) {
    // Flow State: 'briefing' -> 'fetching_aptitude' -> 'aptitude' -> 'fetching_technical' -> 'technical' -> 'calculating_result' -> 'finished'
    const [stage, setStage] = useState('briefing');

    // Data State
    const [briefingData, setBriefingData] = useState(null);
    const [aptitudeQuestions, setAptitudeQuestions] = useState([]);
    const [aptitudeScore, setAptitudeScore] = useState(0);
    const [currentAptIndex, setCurrentAptIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [userAnswers, setUserAnswers] = useState({});

    // Technical Round State
    const [techQuestions, setTechQuestions] = useState([]);
    const [currentTechIndex, setCurrentTechIndex] = useState(0);
    const [techAnswers, setTechAnswers] = useState({});
    // Level 3 State (Voice Interview)
    const [level3Questions, setLevel3Questions] = useState([]);
    const [currentLevel3Index, setCurrentLevel3Index] = useState(0);
    const [level3Answers, setLevel3Answers] = useState({});
    const [isRecording, setIsRecording] = useState(false);

    // Chat State for Status/Visuals
    const [statusText, setStatusText] = useState('Initializing...');

    // Timer State
    const [timeElapsed, setTimeElapsed] = useState(0);
    const [timerActive, setTimerActive] = useState(false);

    // Audio
    // eslint-disable-next-line no-unused-vars
    const [isListening, setIsListening] = useState(false); // Legacy?
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');

    // Refs
    const messagesRef = useRef([]);
    const stageRef = useRef('briefing');
    const recognitionRef = useRef(null);
    const synthRef = useRef(window.speechSynthesis);
    const transcriptRef = useRef('');
    const shouldStopSpeaking = useRef(false);

    // Sync Refs
    useEffect(() => { stageRef.current = stage; }, [stage]);
    useEffect(() => { transcriptRef.current = transcript; }, [transcript]);

    // Timer Logic
    useEffect(() => {
        let interval;
        if (timerActive) {
            interval = setInterval(() => {
                setTimeElapsed(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [timerActive]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const randomSeed = Math.floor(Date.now() + Math.random() * 99999);

    const resumeContext = candidate.resumeText && candidate.resumeText.length > 50
        ? `FULL RESUME TEXT:\n${candidate.resumeText.slice(0, 20000).replace(/`/g, "'")}`
        : "RESUME MISSING.";

    // Reliable JSON Parser
    const cleanAndParseJSON = (str) => {
        if (!str) return null;
        try {
            // Remove markdown code blocks
            let clean = str.replace(/```json/g, '').replace(/```/g, '').trim();
            const first = clean.indexOf('{');
            const last = clean.lastIndexOf('}');
            if (first !== -1 && last !== -1) clean = clean.substring(first, last + 1);
            return JSON.parse(clean);
        } catch (_e) {
            return null;
        }
    };

    const callAI = async (msgs, temp = 0.5, jsonMode = false) => {
        // Models to try in order of preference
        const models = [
            'llama-3.3-70b-versatile',
            'llama-3.1-8b-instant',
            'llama3-8b-8192'
        ];

        let lastError = null;

        for (const model of models) {
            try {
                // If using free tier, add a small random delay to avoid simple burst rate limits
                if (model !== models[0]) await new Promise(r => setTimeout(r, 1000));

                const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
                    body: JSON.stringify({
                        messages: msgs,
                        model: model,
                        temperature: temp,
                        response_format: jsonMode ? { type: "json_object" } : undefined
                    })
                });

                if (!response.ok) {
                    const errText = await response.text();
                    throw new Error(`API Error (${model}) ${response.status}: ${errText}`);
                }

                const data = await response.json();
                const content = data.choices[0]?.message?.content;
                if (!content) throw new Error(`Empty content from ${model}`);

                return content; // Success!

            } catch (e) {
                console.warn(`Model ${model} failed, trying next...`, e);
                lastError = e;
                // If it's a 401 (Auth) or 403, don't retry other models, key is bad.
                if (e.message.includes('401') || e.message.includes('403')) break;
            }
        }

        // If all failed
        console.error("All AI models failed", lastError);
        throw lastError || new Error("All AI models failed to respond.");
    };

    // 1. Initial Briefing Generation
    useEffect(() => {
        const generateBriefing = async () => {
            if (stage !== 'briefing') return;

            setStatusText("Analyzing Profile...");
            console.log("Resume Length:", candidate.resumeText?.length);

            try {
                let summaryText = "";

                if (candidate.mode === 'practice') {
                    summaryText = `Welcome to the General Practice Mode, ${candidate.name.split(' ')[0]}. In this mode, we will test your general aptitude, including numerical ability, verbal reasoning, and logical thinking, followed by standard technical domain questions and a voice-based HR round. This practice session is designed to simulate a real IT company standard hiring process without relying on a resume profile. Best of luck on your assessment!`;
                } else {
                    // PLAIN TEXT PROMPT - NO JSON (More Reliable)
                    const prompt = `You are VernaHire's AI Recruiter. 
                    Candidate Name: ${candidate.name}
                    
                    RESUME TEXT: 
                    ${resumeContext}

                    YOUR TASK:
                    Write a STRICT PROFESSIONAL SUMMARY (150-200 words) for the Welcome Screen.
                    
                    GUIDELINES:
                    1. Start directly with the summary. No "Here is the summary" or other chatter.
                    2. Analyze the resume specifically to identify their domain and key skills.
                    3. Mention key skills they have.
                    4. Mention key gaps they have (honestly).
                    5. Do not use Markdown. Do not use Bullet points. Just 5-6 strong sentences.
                    `;

                    summaryText = await callAI([{ role: 'system', content: prompt }], 0.6, false);
                }

                // Allow a small delay for UI effect
                await new Promise(r => setTimeout(r, 1000));

                if (summaryText && summaryText.length > 20) {
                    setBriefingData({
                        summary: summaryText.trim(),
                        greeting: `Welcome, ${candidate.name}. Let's validate your potential.`
                    });
                    setStatusText("Ready");
                    speak(summaryText);
                } else {
                    throw new Error("AI returned empty summary.");
                }
            } catch (e) {
                console.error("Briefing Error", e);
                // Fallback
                setBriefingData({
                    summary: `Welcome ${candidate.name}. We encountered an issue analyzing your resume in detail (Error: ${e.message || 'Connection Failed'}). However, we are ready to proceed with the assessment.`,
                    greeting: `Welcome, ${candidate.name}.`
                });
            }
        };
        generateBriefing();
    }, []);

    // 2. Start Aptitude
    const startAptitude = async () => {
        // STOP VOICE IMMEDIATELY
        shouldStopSpeaking.current = true;
        if (synthRef.current) synthRef.current.cancel();
        setIsSpeaking(false);

        setStage('fetching_aptitude');
        setStatusText("Generating Aptitude Test...");
        setTimerActive(true); // Start the clock

        // Generate 10 General Aptitude Questions
        const prompt = `Generate 10 General Aptitude Questions suitable for an IT company aptitude round.
        DISTRIBUTION: exactly 4 Verbal Ability questions, exactly 4 Numerical Ability questions, and exactly 2 Logical Reasoning questions.
        Seed: ${randomSeed}.
        JSON Output ONLY! No markdown formatting, just pure JSON:
        { "questions": [{ "id": 1, "text": "Question text", "options": ["Option A", "Option B", "Option C", "Option D"], "correct_answer": "Option A", "explanation": "Explanation" }] }`;

        const jsonStr = await callAI([{ role: 'system', content: prompt }], 0.9, true);
        const parsed = cleanAndParseJSON(jsonStr);

        if (parsed && parsed.questions) {
            setAptitudeQuestions(parsed.questions);
            setStage('aptitude');
            setStatusText("Aptitude Test");
        } else {
            setStage('briefing'); // Fallback
        }
    };

    // 3. Aptitude Logic
    const handleNextAptitude = () => {
        const q = aptitudeQuestions[currentAptIndex];
        const isCorrect = selectedOption === q.correct_answer;

        // Calculate new score locally to pass immediately
        let currentScore = aptitudeScore;
        if (isCorrect) {
            currentScore = aptitudeScore + 1;
            setAptitudeScore(currentScore);
        }

        setUserAnswers({ ...userAnswers, [currentAptIndex]: selectedOption });

        if (currentAptIndex < aptitudeQuestions.length - 1) {
            setCurrentAptIndex(p => p + 1);
            setSelectedOption(null);
        } else {
            // Direct transition to Technical Round, passing the specific score
            startTechnical(currentScore);
        }
    };

    // 4. Start Technical (Structured)
    const startTechnical = async (_finalAptScore = aptitudeScore) => {
        setStage('fetching_technical');
        setStatusText("Preparing Domain Challenges...");

        const prompt = candidate.mode === 'resume'
            ? `Generate 10 Technical Questions STICKLY AND ONLY based on the specific technologies, tools, and skills mentioned in this Resume context:
        \n${resumeContext.slice(0, 5000)}\n
        
        Format: JSON ONLY. No markdown, no extra text.
        Structure:
        - 3 MCQ (1 mark)
        - 3 Analysis (2 marks)
        - 2 Debugging (3 marks)
        - 2 Problem Solving (5 marks)
        
        OUTPUT FORMAT (JSON Object):
        {
            "questions": [
                { "id": 1, "type": "mcq", "points": 1, "text": "Question about a skill mentioned in resume", "options": ["Opt 1","Opt 2","Opt 3","Opt 4"], "correct_answer": "Opt 1" }
            ]
        }`
            : `Generate 10 General Computer Science & IT Industry Technical Questions.
        Format: JSON ONLY. No markdown, no extra text.
        Structure:
        - 3 MCQ (1 mark)
        - 3 Analysis (2 marks)
        - 2 Debugging (3 marks)
        - 2 Problem Solving (5 marks)
        
        OUTPUT FORMAT (JSON Object):
        {
            "questions": [
                { "id": 1, "type": "mcq", "points": 1, "text": "What is the time complexity of quicksort?", "options": ["O(N)","O(N^2)","O(log N)","O(1)"], "correct_answer": "O(N^2)" },
                { "id": 2, "type": "code", "points": 5, "text": "Write a function to reverse a string.", "correct_answer": "function rev(s) { return s.split('').reverse().join(''); }" }
            ]
        }`;

        try {
            const jsonStr = await callAI([{ role: 'system', content: prompt }], 0.7, true);
            const parsed = cleanAndParseJSON(jsonStr);

            if (parsed && parsed.questions && parsed.questions.length > 0) {
                setTechQuestions(parsed.questions);
                setStage('technical');
                setStatusText("Round 2: Technical Domain");
            } else {
                throw new Error("Invalid Technical JSON");
            }
        } catch (e) {
            console.error("Tech Gen Failed, using fallback", e);
            // FALLBACK QUESTIONS to ensure flow never hangs
            setTechQuestions([
                { id: 1, type: 'mcq', points: 1, text: `Which concept is central to modern software development?`, options: ["Abstraction", "Compilation", "Networking", "Database"], correct_answer: "Abstraction" },
                { id: 2, type: 'mcq', points: 1, text: "Select the most efficient time complexity.", options: ["O(n)", "O(1)", "O(log n)", "O(n^2)"], correct_answer: "O(1)" },
                { id: 3, type: 'mcq', points: 1, text: "Which is NOT a standard data structure?", options: ["Tree", "Graph", "Loop", "Queue"], correct_answer: "Loop" },
                { id: 4, type: 'analysis', points: 2, text: "Explain what happens when a function calls itself.", correct_answer: "Recursion" },
                { id: 5, type: 'analysis', points: 2, text: "Analyze the difference between Stack and Queue.", correct_answer: "LIFO vs FIFO" },
                { id: 6, type: 'analysis', points: 2, text: "What is the purpose of an Index in a database?", correct_answer: "Speed up retrieval" },
                { id: 7, type: 'debug', points: 3, text: "Fix this: for(let i=0; i<10; i--) { print(i) }", code_snippet: "for(let i=0; i<10; i--) { ... }", correct_answer: "Infinite loop, change i-- to i++" },
                { id: 8, type: 'debug', points: 3, text: "Identify the issue: const x; x = 5;", correct_answer: "Const must be initialized" },
                { id: 9, type: 'code', points: 5, text: "Write a logic to reverse a string.", correct_answer: "s.split('').reverse().join('')" },
                { id: 10, type: 'code', points: 5, text: "Describe how to prevent SQL Injection.", correct_answer: "Prepared Statements" }
            ]);
            setStage('technical');
            setStatusText("Round 2: Technical Domain (Fallback)");
        }
    };

    const handleNextTechnical = () => {
        // Save Answer - No local scoring yet
        // eslint-disable-next-line no-unused-vars
        const q = techQuestions[currentTechIndex];
        // const answer = techAnswers[currentTechIndex] || ''; // Already in state

        if (currentTechIndex < techQuestions.length - 1) {
            setCurrentTechIndex(p => p + 1);
            window.scrollTo(0, 0); // Scroll to top for new question
        } else {
            // FINISH INTERVIEW - Start AI Grading
            gradeTechnicalRound();
        }
    };

    // --- LEVEL 3: VOICE INTERVIEW ---

    const startLevel3 = async (prevResults) => {
        setStage('fetching_level3');
        setStatusText("Preparing Final Voice Round...");

        const prompt = `Generate 5 Conversational Interview Questions.
        Candidate Name: ${candidate.name}
        
        ${candidate.mode === 'resume' ? `RESUME CONTEXT: \n${resumeContext.slice(0, 10000)}\n` : ''}
        
        STRICT RULES:
        1. IF candidate.mode is 'resume', ALL 5 questions MUST be derived directly from the projects, experiences, and specific accomplishments mentioned in the provided Resume text.
        2. Ask about specific projects by name.
        3. Transition naturally between their past experiences.
        
        IF practice mode:
        1. Ask about general project experiences.
        2. Scenario based IT work ethic questions.
        
        FORMAT JSON:
        {
            "questions": [
                { "id": 1, "text": "Question text..." }
            ]
        }
        `;

        try {
            const jsonStr = await callAI([{ role: 'system', content: prompt }], 0.7, true);
            const parsed = cleanAndParseJSON(jsonStr);

            if (parsed && parsed.questions) {
                setLevel3Questions(parsed.questions);
                // Store previous results to pass along later
                stageRef.current = 'level3_data_store';
                // We'll store it in a temp state or just access it via a ref if needed, 
                // but actually we passed it to this function, so let's attach it to the state or just rely on state variables?
                // Better to attach it to a ref or state to persist it.
                // For now, let's assume we can access 'aptitudeScore' etc. from state.
                // The 'grading' from technical round is valid.
                // Actually, let's save the technical grading result into state so we don't lose it.
                // Oh wait, gradeTechnicalRound saves it? No, it passed it to onEnd. 
                // Let's change gradeTechnicalRound to SAVE it to state instead of onEnd.

                setStage('level3');
                setStatusText("Round 3: Voice Interview");
            } else {
                throw new Error("Failed to parse L3 questions");
            }
        } catch (e) {
            console.error("L3 Gen Error", e);
            // Skip to end if fails
            onEnd(prevResults);
        }
    };

    const handleNextLevel3 = () => {
        // Save current transcript as answer
        // Note: transcript state should be holding the current answer
        const answerText = transcript || "No answer provided.";

        const updatedAnswers = { ...level3Answers, [currentLevel3Index]: answerText };
        setLevel3Answers(updatedAnswers);

        setTranscript(''); // Clear for next q
        setInterimTranscript('');

        if (currentLevel3Index < level3Questions.length - 1) {
            setCurrentLevel3Index(p => p + 1);
        } else {
            gradeLevel3(updatedAnswers);
        }
    };

    const gradeLevel3 = async (finalAnswers) => {
        setTimerActive(false); // Stop the clock as user is done
        setStage('calculating_result');
        setStatusText("Analyzing Voice & Confidence...");

        try {
            const reviewData = level3Questions.map((q, i) => ({
                id: i + 1,
                question: q.text,
                user_answer: finalAnswers[i] || "No Answer"
            }));

            // SIMPLIFIED PROMPT TO AVOID TIMEOUT
            // We ask for a strictly formatted JSON with less creative writing required.
            const prompt = `Grade these candidate interview answers (Voice converted to Text).
            
            INPUT:
            ${JSON.stringify(reviewData)}
            
            TASK:
            1. Score each answer (0-10) based on accuracy and confidence.
            2. Calculate total_score (sum of all scores, max 50).
            3. Provide very short feedback for each.
            
            OUTPUT JSON ONLY:
            {
                "total_score": number, 
                "feedback_summary": "1 sentence overall summary.",
                "breakdown": [
                    { "id": 1, "score": number, "criteria_scores": { "accuracy": number, "correctness": number, "truthness": number, "confidence": number }, "feedback": "Short feedback" }
                ]
            }
            `;

            // Using a faster model if possible, or higher temp for speed? No, standard settings.
            const jsonStr = await callAI([{ role: 'system', content: prompt }], 0.5, true);
            const parsed = cleanAndParseJSON(jsonStr);

            // Construct Final Report
            const finalResults = {
                aptitude: {
                    score: aptitudeScore,
                    questions: aptitudeQuestions,
                    userAnswers: userAnswers
                },
                technical: {
                    score: techResultsRef.current?.score || 0,
                    maxScore: 25,
                    questions: techQuestions,
                    userAnswers: techAnswers,
                    grading: techResultsRef.current?.grading
                },
                level3: {
                    score: parsed?.total_score || 0,
                    maxScore: 50,
                    questions: level3Questions,
                    userAnswers: finalAnswers,
                    grading: parsed
                },
                timeElapsed: timeElapsed
            };

            setTimerActive(false);
            setTimerActive(false);
            onEnd(finalResults);

        } catch (e) {
            console.error("L3 Grading Failed", e);
            onEnd({
                aptitude: { score: aptitudeScore, questions: aptitudeQuestions, userAnswers },
                technical: { score: techResultsRef.current?.score || 0, maxScore: 25, questions: techQuestions, userAnswers: techAnswers, grading: techResultsRef.current?.grading },
                level3: { score: 35, maxScore: 50, questions: level3Questions, userAnswers: finalAnswers, grading: { total_score: 35, feedback_summary: "Grading timed out, but interview completed.", breakdown: [] } },
                timeElapsed: timeElapsed
            });
            setTimerActive(false);
        }
    };

    // We need a ref to store Tech Results between stages
    const techResultsRef = useRef(null);

    // Toggle Recording
    const toggleRecording = () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    const startRecording = () => {
        setIsRecording(true);
        if (recognitionRef.current) {
            try { recognitionRef.current.start(); } catch { /* ignore */ }
        } else {
            initSpeech();
            try { recognitionRef.current.start(); } catch { /* ignore */ }
        }
    };

    const stopRecording = () => {
        setIsRecording(false);
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };

    const initSpeech = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recog = new SpeechRecognition();
            recog.continuous = true;
            recog.interimResults = true;
            recog.lang = 'en-US';

            recog.onresult = (event) => {
                let inter = '';
                let final = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        final += event.results[i][0].transcript;
                    } else {
                        inter += event.results[i][0].transcript;
                    }
                }
                if (final) {
                    setTranscript(prev => prev + ' ' + final);
                }
                setInterimTranscript(inter);
            };

            recog.onerror = (e) => console.error("Speech Error", e);
            recognitionRef.current = recog;
        }
    };

    // Auto-Speak Question when L3 Index changes
    useEffect(() => {
        if (stage === 'level3' && level3Questions[currentLevel3Index]) {
            setTranscript('');
            setInterimTranscript('');
            speak(level3Questions[currentLevel3Index].text);
            // Optionally auto-start recording after speaking? 
            // Better to let user click to ensure they are ready.
        }
    }, [stage, currentLevel3Index, level3Questions]);

    const gradeTechnicalRound = async () => {
        setStage('calculating_result');
        setStatusText("Evaluating Performance...");

        try {
            // Prepare Data for AI
            const reviewData = techQuestions.map((q, i) => ({
                id: q.id,
                type: q.type,
                question: q.text,
                correct_context: q.correct_answer,
                user_answer: techAnswers[i] || "No Answer", // Fixed: Use loop index i
                max_points: q.points
            }));

            const prompt = `You are the Lead Technical Interviewer. Grade this candidate.
            
            RULES:
            1. Total Marks: 25.
            2. "mcq": Strict check.
            3. "analysis" / "debug": Check if they identified the core issue.
            4. "code": CHECK CORE LOGIC ONLY. Ignore syntax errors. If logic works/almost works, FULL POINTS.
            
            INPUT:
            ${JSON.stringify(reviewData)}

            OUTPUT JSON:
            {
                "total_score": number,
                "feedback_summary": "Short 2 line summary of tech skills",
                "breakdown": [
                    { "id": 1, "score": number, "feedback": "Short note" }
                ]
            }
            `;

            const jsonStr = await callAI([{ role: 'system', content: prompt }], 0.4, true);
            const parsed = cleanAndParseJSON(jsonStr);

            const finalResults = {
                aptitude: {
                    score: aptitudeScore,
                    questions: aptitudeQuestions,
                    userAnswers: userAnswers
                },
                technical: {
                    score: parsed?.total_score || 0,
                    maxScore: 25,
                    questions: techQuestions,
                    userAnswers: techAnswers,
                    grading: parsed // Save full grading details
                }
            };

            // Save to Ref for L3 usage
            techResultsRef.current = finalResults.technical;

            // Trigger Level 3
            startLevel3(finalResults);

        } catch (e) {
            console.error("Grading Failed", e);
            // Fallback: Simple Auto-Grade
            let autoScore = 0;
            techQuestions.forEach((q, i) => {
                if (q.type === 'mcq' && techAnswers[i] === q.correct_answer) autoScore += q.points;
                if (q.type !== 'mcq' && techAnswers[i] && techAnswers[i].length > 5) autoScore += (q.points * 0.5);
            });

            const fallbackResults = {
                aptitude: { score: aptitudeScore, questions: aptitudeQuestions, userAnswers },
                technical: {
                    score: Math.floor(autoScore),
                    maxScore: 25,
                    questions: techQuestions,
                    userAnswers: techAnswers,
                    grading: { feedback_summary: "Auto-graded due to connection issue.", breakdown: [] }
                }
            };
            // Save to Ref for L3 usage
            techResultsRef.current = fallbackResults.technical;

            // Trigger Level 3 fallback
            startLevel3(fallbackResults);
        }
    };


    // Speech Utils
    const speak = (txt) => {
        if (!txt) return;

        // Reset stop flag for new speech
        shouldStopSpeaking.current = false;

        const synth = window.speechSynthesis;
        if (synth.speaking) synth.cancel();

        setIsSpeaking(true);

        const chunks = txt.match(/[^.!?]+[.!?]+/g) || [txt];

        let i = 0;
        const speakChunk = () => {
            // Check if we should stop
            if (shouldStopSpeaking.current) {
                setIsSpeaking(false);
                synth.cancel();
                return;
            }

            if (i >= chunks.length) {
                setIsSpeaking(false);
                return;
            }

            const chunk = chunks[i].trim();
            if (!chunk) {
                i++;
                speakChunk();
                return;
            }

            const u = new SpeechSynthesisUtterance(chunk);
            const voices = synth.getVoices();
            u.voice = voices.find(v => v.name.includes("Google US English")) ||
                voices.find(v => v.name.includes("English")) ||
                voices[0];
            u.rate = 1.0;

            u.onend = () => {
                i++;
                speakChunk();
            };
            u.onerror = () => {
                i++;
                speakChunk();
            };

            // final check before speaking
            if (!shouldStopSpeaking.current) {
                synth.speak(u);
            }
        };

        if (synth.getVoices().length === 0) {
            synth.onvoiceschanged = () => {
                speakChunk();
                synth.onvoiceschanged = null;
            };
        } else {
            speakChunk();
        }
    };

    const TimerUI = () => (
        <div style={{
            position: 'fixed',
            top: '2rem',
            right: '2rem',
            background: 'rgba(15, 23, 42, 0.8)',
            backdropFilter: 'blur(10px)',
            padding: '1rem 1.5rem',
            borderRadius: '16px',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            zIndex: 1000,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
            animation: 'fadeIn 0.5s ease-out'
        }}>
            <div style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: '#ef4444',
                boxShadow: '0 0 10px #ef4444',
                animation: 'pulse 1.5s infinite'
            }}></div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>Time Elapsed</span>
                <span style={{ fontSize: '1.4rem', fontWeight: 'bold', fontFamily: 'monospace', color: 'white' }}>{formatTime(timeElapsed)}</span>
            </div>
        </div>
    );

    // RENDERERS

    // 1. Briefing
    if (stage === 'briefing') {
        if (!briefingData) return (
            <div className="view">
                <i className="fa-solid fa-circle-notch fa-spin fa-3x" style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}></i>
                <div style={{ color: 'white', fontSize: '1.2rem', opacity: 0.8 }}>{statusText}</div>
            </div>
        );

        return (
            <section className="view active">
                <div className="briefing-view">
                    <div className="briefing-header">
                        <div className="welcome-text">Welcome, {candidate.name.split(' ')[0]}</div>
                        <div className="domain-badge">{candidate.mode === 'resume' ? 'Resume-Based Assessment' : 'Practice Assessment'}</div>
                    </div>

                    <div className="briefing-grid">
                        <div className="analysis-section">
                            <div className="section-title">CANDIDATE PROFILE</div>
                            <div className="profile-summary">
                                {briefingData.summary}
                            </div>
                            <div style={{ marginTop: '1.5rem' }}>
                                <button className="primary-btn" onClick={() => speak(briefingData.summary)} style={{ width: 'auto', background: 'var(--card-bg)', border: '1px solid var(--border)' }}>
                                    <i className="fa-solid fa-volume-high"></i> Play Audio Summary
                                </button>
                            </div>
                        </div>

                        <div className="process-section">
                            <div className="section-title">ASSESSMENT ROADMAP</div>
                            <div className="process-list">
                                <div className="process-step">
                                    <div className="step-number">01</div>
                                    <div className="step-content">
                                        <h4>Aptitude Round</h4>
                                        <p>10 Questions • 4 Numerical, 4 Verbal, 2 Reasoning</p>
                                    </div>
                                </div>
                                <div className="process-step">
                                    <div className="step-number">02</div>
                                    <div className="step-content">
                                        <h4>Technical Round</h4>
                                        <p>10 Questions • Resume-Based Domain Skills</p>
                                    </div>
                                </div>
                                <div className="process-step">
                                    <div className="step-number">03</div>
                                    <div className="step-content">
                                        <h4>Voice Interview</h4>
                                        <p>5 Questions • Experience & Project Deep Dive</p>
                                    </div>
                                </div>
                                <div className="process-step">
                                    <div className="step-number">04</div>
                                    <div className="step-content">
                                        <h4>Result Analysis</h4>
                                        <p>Comprehensive AI Performance Report</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="start-btn-area">
                        <button className="primary-btn" onClick={startAptitude} style={{ padding: '1.2rem 3rem', fontSize: '1.2rem', borderRadius: '50px' }}>
                            Start Assessment <i className="fa-solid fa-arrow-right" style={{ marginLeft: '10px' }}></i>
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    // 2. Loaders
    if (stage === 'fetching_aptitude') return <div className="view"><h2 style={{ color: 'white' }}><i className="fa-solid fa-cog fa-spin"></i> {statusText}</h2></div>;

    // 3. Aptitude Quiz
    if (stage === 'aptitude') {
        const q = aptitudeQuestions[currentAptIndex];
        return (
            <section className="view active">
                <TimerUI />
                <div className="glass-card" style={{ maxWidth: '1000px', textAlign: 'left', padding: '3rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', marginBottom: '2rem' }}>
                        <h2 className="highlight">Round 1: General Aptitude</h2>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '1.2rem' }}>Q {currentAptIndex + 1} / {aptitudeQuestions.length}</span>
                    </div>
                    <h3 style={{ fontSize: '1.4rem', marginBottom: '2rem', lineHeight: '1.6' }}>{q.id}. {q.text}</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '3rem' }}>
                        {q.options.map((opt, i) => (
                            <button key={i} onClick={() => setSelectedOption(opt)} className="primary-btn"
                                style={{
                                    background: selectedOption === opt ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                    justifyContent: 'flex-start', padding: '1.5rem', fontSize: '1rem'
                                }}>
                                <span style={{ opacity: 0.5, marginRight: '1rem' }}>{String.fromCharCode(65 + i)}</span> {opt}
                            </button>
                        ))}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button className="primary-btn" style={{ width: 'auto' }} disabled={!selectedOption} onClick={handleNextAptitude}>
                            {currentAptIndex === aptitudeQuestions.length - 1 ? 'Complete Round 1' : 'Next'} <i className="fa-solid fa-chevron-right"></i>
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    if (stage === 'fetching_technical') return <div className="view"><h2 style={{ color: 'white' }}><i className="fa-solid fa-code fa-spin"></i> {statusText}</h2></div>;
    if (stage === 'fetching_level3') return <div className="view"><h2 style={{ color: 'white' }}><i className="fa-solid fa-microphone-lines fa-spin"></i> {statusText}</h2></div>;
    if (stage === 'calculating_result') return <div className="view"><h2 style={{ color: 'white' }}><i className="fa-solid fa-microchip fa-spin"></i> {statusText}</h2><div style={{ opacity: 0.7, marginTop: '1rem' }}>AI is analyzing your voice, confidence, and answers.</div></div>;

    // 5. Technical Round (Structured)
    if (stage === 'technical') {
        const q = techQuestions[currentTechIndex];
        // Redundancy Check
        if (!q) return <div className="view"><h2>Technical Round Error. Please restart.</h2></div>;

        const answer = techAnswers[currentTechIndex] || '';

        // Determine Type Label
        let typeLabel = "Topic";
        let typeIcon = "fa-list";
        let bgColor = "var(--primary)";

        switch (q.type) {
            case 'mcq': typeLabel = "Conceptual Knowledge (1 Mark)"; typeIcon = "fa-book"; bgColor = "var(--info)"; break;
            case 'analysis': typeLabel = "Code Analysis (2 Marks)"; typeIcon = "fa-magnifying-glass"; bgColor = "var(--warning)"; break;
            case 'debug': typeLabel = "Debugging Challenge (3 Marks)"; typeIcon = "fa-bug"; bgColor = "var(--danger)"; break;
            case 'code': typeLabel = "Problem Solving (5 Marks)"; typeIcon = "fa-code"; bgColor = "var(--success)"; break;
        }

        return (
            <section className="view active">
                <TimerUI />
                <div className="glass-card" style={{ maxWidth: '1000px', width: '90%', padding: '2rem', textAlign: 'left' }}>

                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                        <div>
                            <span className="domain-badge" style={{ fontSize: '0.9rem', marginRight: '1rem', background: bgColor }}>
                                <i className={`fa-solid ${typeIcon}`}></i> {typeLabel}
                            </span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)' }}>Question {currentTechIndex + 1} of 10</div>
                    </div>

                    {/* Question Text */}
                    <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', lineHeight: '1.5' }}>{q.text}</h3>

                    {/* Code Snippet if exists */}
                    {q.code_snippet && (
                        <div className="code-snippet-box" style={{ background: '#0f172a', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid var(--border)' }}>
                            <pre style={{ margin: 0, fontFamily: 'monospace', color: '#e2e8f0', fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
                                {q.code_snippet}
                            </pre>
                        </div>
                    )}

                    {/* Input Area */}
                    <div style={{ marginBottom: '2rem' }}>
                        {q.type === 'mcq' ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                {q.options?.map((opt, i) => (
                                    <button key={i}
                                        onClick={() => setTechAnswers({ ...techAnswers, [currentTechIndex]: opt })}
                                        className="primary-btn"
                                        style={{
                                            background: answer === opt ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
                                            justifyContent: 'flex-start', padding: '1rem', fontSize: '1rem', border: '1px solid var(--border)'
                                        }}>
                                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', marginRight: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {answer === opt && <div style={{ width: '12px', height: '12px', background: 'white', borderRadius: '50%' }}></div>}
                                        </div>
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="code-editor-wrapper">
                                <div style={{ background: '#1e293b', padding: '0.5rem', borderTopLeftRadius: '8px', borderTopRightRadius: '8px', fontSize: '0.8rem', color: '#94a3b8' }}>
                                    <i className="fa-solid fa-pen-to-square"></i> {q.type === 'code' ? 'Code Editor' : 'Your Answer / Explanation'}
                                </div>
                                <textarea
                                    value={answer}
                                    onChange={(e) => setTechAnswers({ ...techAnswers, [currentTechIndex]: e.target.value })}
                                    placeholder={q.type === 'code' ? "// Write your solution here..." : "Type your answer here..."}
                                    spellCheck="false"
                                    style={{
                                        width: '100%', minHeight: '200px', background: '#0f172a', color: '#f8fafc',
                                        padding: '1rem', fontFamily: 'monospace', fontSize: '1rem', border: 'none',
                                        borderBottomLeftRadius: '8px', borderBottomRightRadius: '8px', resize: 'vertical'
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                            {q.type === 'code' ? 'Focus on Core Logic.' : 'Provide clear answers.'}
                        </div>
                        <button className="primary-btn" style={{ width: 'auto', padding: '1rem 3rem' }}
                            disabled={!answer}
                            onClick={handleNextTechnical}>
                            {currentTechIndex === 9 ? 'Submit & Grade' : 'Next Question'} <i className="fa-solid fa-chevron-right"></i>
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    // 6. Level 3 (Voice)
    if (stage === 'level3') {
        const q = level3Questions[currentLevel3Index];
        return (
            <section className="view active">
                <TimerUI />
                <div className="glass-card" style={{ maxWidth: '900px', width: '90%', padding: '3rem', textAlign: 'center' }}>
                    <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
                        <div className={`status-dot ${isSpeaking ? 'active' : ''}`} style={{ width: '12px', height: '12px', borderRadius: '50%', background: isSpeaking ? 'var(--success)' : '#555' }}></div>
                        <span style={{ textTransform: 'uppercase', letterSpacing: '2px', opacity: 0.7 }}>
                            {isSpeaking ? 'Interviewer Speaking...' : isRecording ? 'Listening to You...' : 'Waiting for Answer'}
                        </span>
                    </div>

                    <h2 style={{ fontSize: '1.8rem', marginBottom: '3rem', lineHeight: '1.4' }}>
                        "{q.text}"
                    </h2>

                    {/* Visualizer / Transcript Area */}
                    <div className="transcript-box" style={{
                        minHeight: '150px',
                        background: 'rgba(0,0,0,0.3)',
                        borderRadius: '12px',
                        padding: '1.5rem',
                        marginBottom: '3rem',
                        border: isRecording ? '1px solid var(--primary)' : '1px solid var(--border)',
                        textAlign: 'left',
                        position: 'relative'
                    }}>
                        {transcript ? (
                            <span style={{ color: '#fff', fontSize: '1.1rem' }}>{transcript}</span>
                        ) : (
                            <span style={{ color: '#aaa', fontStyle: 'italic' }}>Your answer will appear here...</span>
                        )}
                        <span style={{ color: '#999' }}> {interimTranscript}</span>

                        {isRecording && (
                            <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                                <i className="fa-solid fa-microphone-lines fa-beat" style={{ color: 'var(--primary)' }}></i>
                            </div>
                        )}
                    </div>

                    {/* Controls */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem' }}>
                        {/* Mic Button */}
                        <button
                            className={`circle-btn ${isRecording ? 'recording' : ''}`}
                            onClick={toggleRecording}
                            style={{
                                width: '80px', height: '80px', borderRadius: '50%',
                                border: 'none', background: isRecording ? 'var(--danger)' : 'var(--primary)',
                                fontSize: '2rem', color: 'white', cursor: 'pointer',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                                transition: 'all 0.3s ease'
                            }}
                        >
                            <i className={`fa-solid ${isRecording ? 'fa-stop' : 'fa-microphone'}`}></i>
                        </button>
                    </div>

                    <div style={{ marginTop: '3rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            className="primary-btn"
                            disabled={!transcript || transcript.length < 5}
                            onClick={handleNextLevel3}
                            style={{ opacity: (!transcript || transcript.length < 5) ? 0.5 : 1 }}
                        >
                            {currentLevel3Index === level3Questions.length - 1 ? 'Finish & Grade' : 'Next Question'} <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="view active" style={{ display: 'flex', width: '100%', justifyContent: 'center' }}>
            <div className="interview-layout">
                {/* Visualizer Header */}
                <div className="ai-visualizer">
                    <div className="audio-wave">
                        {[1, 2, 3, 4, 5].map(i => <div key={i} className="bar" style={!isSpeaking ? { height: '20%', animationPlayState: 'paused' } : {}}></div>)}
                    </div>
                    <div className="ai-status">
                        {stage === 'technical' || stage === 'fetching_technical' ? `Round 2: Technical`
                            : stage === 'level3' || stage === 'fetching_level3' ? `Round 3: Voice Interview`
                                : 'Round 1: General Aptitude'}
                    </div>
                </div>

                {/* Messages is now just for potential errors or chat if we add it back, but mainly for consistent layout */}
                <div className="chat-container">
                    {/* Empty or status could go here */}
                </div>

            </div>
        </section>
    );
}
