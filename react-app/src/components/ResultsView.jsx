import { useState } from 'react';

export default function ResultsView({ messages: results, candidate, apiKey: _apiKey, onRestart }) {
    const { aptitude, technical, level3 } = results || {};
    const [activeTab, setActiveTab] = useState('summary'); // summary, technical, voice

    // Safety checks
    const aptScore = aptitude?.score || 0;
    const techScore = technical?.score || 0;
    const techMax = technical?.maxScore || 25;
    const l3Score = level3?.score || 0;
    const l3Max = level3?.maxScore || 50;

    // Calculations
    const aptMax = aptitude?.questions?.length || 5;
    const aptPercent = (aptScore / aptMax) * 100;
    const techPercent = (techScore / techMax) * 100;
    const l3Percent = (l3Score / l3Max) * 100;

    // Weighted Score: Aptitude (20%), Technical (40%), Voice (40%)
    // Original weightings: 25, 35, 40. keeping original logic
    const overallScore = ((aptScore / aptMax) * 25) + ((techScore / techMax) * 35) + ((l3Score / l3Max) * 40);

    const getGrade = (score) => {
        if (score >= 90) return { label: 'Outstanding', color: '#22c55e' };
        if (score >= 80) return { label: 'Excellent', color: '#10b981' };
        if (score >= 70) return { label: 'Good', color: '#3b82f6' };
        if (score >= 50) return { label: 'Average', color: '#f59e0b' };
        return { label: 'Needs Improvement', color: '#ef4444' };
    };

    const overallGrade = getGrade(overallScore);

    const handlePrint = () => {
        window.print();
    };

    return (
        <section className="view active" style={{ display: 'flex', flexDirection: 'column', padding: '2rem', justifyContent: 'flex-start', alignItems: 'center' }}>

            {/* Main Report Container */}
            <div className="report-container" style={{
                width: '100%',
                maxWidth: '1200px',
                background: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(20px)',
                borderRadius: '24px',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                minHeight: '85vh',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
            }}>

                {/* Header */}
                <div style={{
                    padding: '2rem 3rem',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'rgba(255,255,255,0.02)'
                }}>
                    <div>
                        <h1 style={{ fontSize: '1.8rem', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                            <i className="fa-solid fa-file-contract" style={{ color: 'var(--primary)' }}></i>
                            Competency Assessment Report
                        </h1>
                        <div style={{ display: 'flex', gap: '2rem', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                            <span><i className="fa-solid fa-user" style={{ marginRight: '0.5rem' }}></i> {candidate?.name || 'Candidate'}</span>
                            <span><i className="fa-solid fa-briefcase" style={{ marginRight: '0.5rem' }}></i> {candidate?.mode === 'resume' ? 'Resume-Based Assessment' : 'Practice Assessment'}</span>
                            <span><i className="fa-solid fa-clock" style={{ marginRight: '0.5rem' }}></i> {results?.timeElapsed ? `${Math.floor(results.timeElapsed / 60)}m ${results.timeElapsed % 60}s` : 'N/A'}</span>
                            <span><i className="fa-solid fa-calendar" style={{ marginRight: '0.5rem' }}></i> {new Date().toLocaleDateString()}</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="secondary-btn" onClick={handlePrint} style={{
                            background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', padding: '0.8rem 1.5rem', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s'
                        }}>
                            <i className="fa-solid fa-print"></i> Print
                        </button>
                        <button className="primary-btn" onClick={onRestart} style={{ width: 'auto', padding: '0.8rem 2rem', fontSize: '1rem' }}>
                            <i className="fa-solid fa-rotate-left"></i> New Assessment
                        </button>
                    </div>
                </div>

                {/* Body Content */}
                <div style={{ display: 'flex', flex: 1 }}>

                    {/* Sidebar / Summary Column */}
                    <div style={{
                        width: '320px',
                        borderRight: '1px solid rgba(255,255,255,0.1)',
                        padding: '2rem',
                        background: 'rgba(0,0,0,0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2rem'
                    }}>
                        {/* Overall Score Card */}
                        <div style={{
                            background: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.15), transparent 70%)',
                            padding: '2rem 1rem',
                            borderRadius: '20px',
                            border: '1px solid rgba(255,255,255,0.05)',
                            textAlign: 'center'
                        }}>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '1rem' }}>Overall Performance</div>
                            <div style={{ fontSize: '4rem', fontWeight: '800', lineHeight: 1, marginBottom: '0.5rem', color: overallGrade.color }}>
                                {overallScore.toFixed(0)}<span style={{ fontSize: '1.5rem', opacity: 0.5 }}>%</span>
                            </div>
                            <div style={{
                                display: 'inline-block',
                                padding: '0.3rem 1rem',
                                borderRadius: '50px',
                                background: `${overallGrade.color}20`,
                                color: overallGrade.color,
                                fontWeight: '600',
                                fontSize: '0.9rem',
                                border: `1px solid ${overallGrade.color}40`
                            }}>
                                {overallGrade.label}
                            </div>
                        </div>

                        {/* Breakdown List */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <ScoreRow label="Aptitude" score={aptScore} max={aptMax} color="var(--success)" icon="fa-brain" weight="25%" />
                            <ScoreRow label="Technical" score={techScore} max={techMax} color="var(--secondary)" icon="fa-code" weight="35%" />
                            <ScoreRow label="Communication" score={l3Score} max={l3Max} color="#8b5cf6" icon="fa-microphone-lines" weight="40%" />
                        </div>

                        {/* Time taken */}
                         <div style={{
                            padding: '1rem',
                            background: 'rgba(255,255,255,0.02)',
                            borderRadius: '16px',
                            border: '1px solid rgba(255,255,255,0.05)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem'
                        }}>
                             <div style={{
                                width: '40px', height: '40px', borderRadius: '8px',
                                background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>
                                <i className="fa-solid fa-hourglass-half"></i>
                            </div>
                            <div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Duration</div>
                                <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>{results?.timeElapsed ? `${Math.floor(results.timeElapsed / 60)}m ${results.timeElapsed % 60}s` : 'N/A'}</div>
                            </div>
                        </div>

                        {/* AI Summary Widget */}
                        <div style={{ marginTop: 'auto', padding: '1.5rem', background: 'rgba(59, 130, 246, 0.08)', borderRadius: '16px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: '#60a5fa' }}>
                                <i className="fa-solid fa-robot"></i> <span style={{ fontWeight: '600' }}>AI Insight</span>
                            </div>
                            <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.8)', lineHeight: '1.6', fontStyle: 'italic' }}>
                                "{technical?.grading?.feedback_summary || level3?.grading?.feedback_summary || "Candidate has shown consistent performance across all modules."}"
                            </p>
                        </div>
                    </div>

                    {/* Main Content Area */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>

                        {/* Tabs */}
                        <div style={{
                            display: 'flex',
                            borderBottom: '1px solid rgba(255,255,255,0.1)',
                            padding: '0 2rem'
                        }}>
                            <TabButton id="summary" label="Executive Summary" icon="fa-chart-pie" active={activeTab} onClick={setActiveTab} />
                            <TabButton id="aptitude" label="Aptitude Review" icon="fa-brain" active={activeTab} onClick={setActiveTab} />
                            <TabButton id="technical" label="Technical Deep Dive" icon="fa-microchip" active={activeTab} onClick={setActiveTab} />
                            <TabButton id="voice" label="Interview Analysis" icon="fa-comments" active={activeTab} onClick={setActiveTab} />
                        </div>

                        {/* Tab Content */}
                        <div style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>

                            {activeTab === 'summary' && (
                                <div className="animate-fade-in">
                                    <h3 style={{ fontSize: '1.4rem', marginBottom: '1.5rem' }}>Performance Overview</h3>

                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
                                        {/* Strengths */}
                                        <div className="card-panel">
                                            <div className="panel-header" style={{ color: 'var(--success)' }}><i className="fa-solid fa-arrow-trend-up"></i> Key Strengths</div>
                                            <ul className="bulleth-list">
                                                {aptPercent > 70 && <li>Strong analytical and logical reasoning capabilities.</li>}
                                                {techPercent > 70 && <li>Solid grasp of core technical concepts.</li>}
                                                {l3Percent > 70 && <li>Excellent articulation and confidence in communication.</li>}
                                                {techPercent > 70 && technical?.grading?.feedback_summary && <li>{technical.grading.feedback_summary.split('.')[0]}.</li>}
                                                {aptPercent <= 70 && techPercent <= 70 && l3Percent <= 70 && <li>Balanced profile with scope for growth.</li>}
                                            </ul>
                                        </div>

                                        {/* Areas for Improvement */}
                                        <div className="card-panel">
                                            <div className="panel-header" style={{ color: 'var(--danger)' }}><i className="fa-solid fa-arrow-trend-down"></i> Areas for Improvement</div>
                                            <ul className="bulleth-list">
                                                {aptPercent < 60 && <li>Foundational logic and problem-solving speed.</li>}
                                                {techPercent < 60 && <li>Deeper understanding of technical implementation details.</li>}
                                                {l3Percent < 60 && <li>Clarity of thought and confidence in verbal responses.</li>}
                                                {l3Percent < 60 && level3?.grading?.feedback_summary && <li>{level3.grading.feedback_summary.split('.')[0]}.</li>}
                                            </ul>
                                        </div>
                                    </div>

                                    <h3 style={{ fontSize: '1.4rem', margin: '2.5rem 0 1.5rem' }}>Evaluation Metrics</h3>
                                    <div style={{ width: '100%', height: '300px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', padding: '2rem' }}>
                                        {/* Simple CSS Bar Chart */}
                                        <BarChartBar label="Logic" percent={aptPercent} color="var(--success)" delay="0s" />
                                        <BarChartBar label="Domain" percent={techPercent} color="var(--secondary)" delay="0.1s" />
                                        <BarChartBar label="Coding" percent={techPercent * 0.9} color="#f59e0b" delay="0.2s" /> {/* Mock logic for coding specific */}
                                        <BarChartBar label="Communication" percent={l3Percent} color="#8b5cf6" delay="0.3s" />
                                        <BarChartBar label="Confidence" percent={l3Percent * 0.95} color="#06b6d4" delay="0.4s" />
                                    </div>
                                </div>
                            )}

                            {activeTab === 'aptitude' && (
                                <div className="animate-fade-in">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2rem' }}>
                                        <h3 style={{ fontSize: '1.4rem' }}>Aptitude Review</h3>
                                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Based on {aptitude?.questions?.length || 0} Questions</span>
                                    </div>

                                    {aptitude?.questions?.map((q, i) => {
                                        const userAnswer = aptitude.userAnswers[i] || aptitude.userAnswers[q.id];
                                        const isCorrect = userAnswer === q.correct_answer;
                                        const color = isCorrect ? 'var(--success)' : 'var(--danger)';
                                        return (
                                            <div key={i} style={{
                                                background: 'rgba(255,255,255,0.03)',
                                                borderRadius: '12px',
                                                marginBottom: '1.5rem',
                                                border: `1px solid ${color}40`,
                                                borderLeft: `4px solid ${color}`
                                            }}>
                                                <div style={{ padding: '1.2rem' }}>
                                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                        Question {i + 1}
                                                    </div>
                                                    <div style={{ fontSize: '1.1rem', marginBottom: '1rem', lineHeight: '1.5' }}>{q.text}</div>

                                                    <div style={{ display: 'flex', gap: '2rem', marginBottom: '1rem' }}>
                                                        <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px' }}>
                                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Your Answer:</div>
                                                            <div style={{ color: isCorrect ? 'var(--success)' : 'var(--danger)', fontWeight: 'bold' }}>{userAnswer || "Not Answered"}</div>
                                                        </div>
                                                        <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px' }}>
                                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.3rem' }}>Correct Answer:</div>
                                                            <div style={{ color: 'var(--success)', fontWeight: 'bold' }}>{q.correct_answer}</div>
                                                        </div>
                                                    </div>

                                                    {q.explanation && (
                                                        <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', fontSize: '0.9rem', color: '#ddd' }}>
                                                            <strong>Explanation:</strong> {q.explanation}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}

                            {activeTab === 'technical' && (
                                <div className="animate-fade-in">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2rem' }}>
                                        <h3 style={{ fontSize: '1.4rem' }}>Technical Round Analysis</h3>
                                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Based on {technical?.questions?.length || 0} Domain Challenges</span>
                                    </div>

                                    {technical?.questions?.map((q, i) => {
                                        const grade = technical.grading?.breakdown?.find(g => g.id === q.id);
                                        const awarded = grade ? grade.score : 0;
                                        return (
                                            <QuestionCard
                                                key={i}
                                                index={i + 1}
                                                question={q.text}
                                                userAnswer={technical.userAnswers[i] || technical.userAnswers[q.id]}
                                                correctAnswer={q.correct_answer}
                                                score={awarded}
                                                maxScore={q.points}
                                                feedback={grade?.feedback}
                                                type={q.type}
                                            />
                                        )
                                    })}
                                </div>
                            )}

                            {activeTab === 'voice' && (
                                <div className="animate-fade-in">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '2rem' }}>
                                        <h3 style={{ fontSize: '1.4rem' }}>Interview Transcript & Analysis</h3>
                                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>AI-Evaluated Conversation</span>
                                    </div>

                                    {level3?.questions?.map((q, i) => {
                                        const grade = level3.grading?.breakdown?.find(g => g.id === (i + 1) || g.id === q.id);

                                        return (
                                            <div key={i} style={{ marginBottom: '2rem', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', overflow: 'hidden' }}>
                                                <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Question {i + 1}</div>
                                                    <div style={{ fontSize: '1.2rem', fontWeight: '500' }}>"{q.text}"</div>
                                                </div>
                                                <div style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.1)' }}>
                                                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                                                        <div style={{ width: '3px', background: '#8b5cf6', borderRadius: '2px' }}></div>
                                                        <div style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.8)', lineHeight: '1.6' }}>
                                                            "{level3.userAnswers[i] || 'No answer provided.'}"
                                                        </div>
                                                    </div>
                                                </div>
                                                {grade && (
                                                    <div style={{ padding: '1rem 1.5rem', background: 'rgba(139, 92, 246, 0.1)', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                                                        <div style={{ fontWeight: 'bold', color: '#a78bfa' }}>Score: {grade.score}/10</div>
                                                        <div style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.1)' }}></div>
                                                        <div style={{ fontSize: '0.95rem', color: '#ddd' }}>{grade.feedback}</div>
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

// Sub-components for cleanliness

const ScoreRow = ({ label, score, max, color, icon, weight }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{
                width: '40px', height: '40px', borderRadius: '8px',
                background: `${color}20`, color: color,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
                <i className={`fa-solid ${icon}`}></i>
            </div>
            <div>
                <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{label}</div>
                <div style={{ fontSize: '0.8rem', opacity: 0.5 }}>{weight} Weight</div>
            </div>
        </div>
        <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{score}/{max}</div>
            <div style={{ width: '60px', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', marginTop: '4px' }}>
                <div style={{ width: `${(score / max) * 100}%`, height: '100%', background: color, borderRadius: '2px' }}></div>
            </div>
        </div>
    </div>
);

const TabButton = ({ id, label, icon, active, onClick }) => (
    <button
        onClick={() => onClick(id)}
        style={{
            padding: '1.5rem',
            background: 'transparent',
            border: 'none',
            borderBottom: active === id ? '2px solid var(--primary)' : '2px solid transparent',
            color: active === id ? 'white' : 'var(--text-secondary)',
            fontSize: '1rem',
            fontWeight: active === id ? '600' : '400',
            cursor: 'pointer',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '0.8rem'
        }}
    >
        <i className={`fa-solid ${icon}`} style={{ opacity: active === id ? 1 : 0.7 }}></i> {label}
    </button>
);

const BarChartBar = ({ label, percent, color, delay }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', width: '12%' }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', paddingBottom: '10px', width: '100%' }}>
            <div style={{
                width: '100%',
                background: color,
                borderTopLeftRadius: '8px',
                borderTopRightRadius: '8px',
                opacity: 0.8,
                transition: 'height 1s ease-out',
                height: `${percent}%`,
                position: 'relative',
                animation: `growBar 0.8s ease-out forwards ${delay}`
            }}>
                <div style={{
                    position: 'absolute', top: '-25px', width: '100%',
                    textAlign: 'center', fontSize: '0.9rem', fontWeight: 'bold'
                }}>
                    {Math.round(percent)}%
                </div>
            </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', width: '100%', textAlign: 'center', paddingTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {label}
        </div>
    </div>
);

const QuestionCard = ({ index, question, userAnswer, correctAnswer, score, maxScore, feedback, type }) => {
    const isCorrect = score === maxScore;
    const isPartial = score > 0 && score < maxScore;
    const color = isCorrect ? 'var(--success)' : isPartial ? 'var(--warning)' : 'var(--danger)';

    return (
        <div style={{
            background: 'rgba(255,255,255,0.03)',
            borderRadius: '12px',
            marginBottom: '1.5rem',
            border: `1px solid ${color}40`,
            borderLeft: `4px solid ${color}`
        }}>
            <div style={{ padding: '1.2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Question {index} • {type}
                    </div>
                    <div style={{ fontSize: '1.1rem', marginBottom: '1rem', lineHeight: '1.5' }}>{question}</div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', fontSize: '0.95rem', fontFamily: 'monospace', color: color }}>
                            <strong style={{ opacity: 0.7, marginRight: '0.5rem' }}>Your Answer:</strong>
                            {userAnswer || "// No answer"}
                        </div>
                        {correctAnswer && (
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', fontSize: '0.95rem', fontFamily: 'monospace', color: 'var(--success)' }}>
                                <strong style={{ opacity: 0.7, marginRight: '0.5rem' }}>Expected Answer:</strong>
                                {correctAnswer}
                            </div>
                        )}
                    </div>
                </div>
                <div style={{ textAlign: 'center', minWidth: '80px' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: color }}>{score}</div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>/ {maxScore}</div>
                </div>
            </div>
            {feedback && (
                <div style={{ padding: '0.8rem 1.2rem', background: `${color}10`, borderBottomRightRadius: '12px', fontSize: '0.9rem', color: '#ddd' }}>
                    <i className="fa-solid fa-circle-info" style={{ color, marginRight: '0.5rem' }}></i> {feedback}
                </div>
            )}
        </div>
    )
}

// Add styled components via basic CSS-in-JS object where possible or just keep inline for simplicity in this file.
