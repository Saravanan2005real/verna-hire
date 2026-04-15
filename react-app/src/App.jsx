import { useState } from 'react';
import SetupView from './components/SetupView';
import InterviewView from './components/InterviewView';
import ResultsView from './components/ResultsView';
import './index.css';

function App() {
  const [view, setView] = useState('setup');
  const [candidate, setCandidate] = useState(null);
  const [interviewHistory, setInterviewHistory] = useState([]);

  // Hardcoded API Key as requested
  const API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';

  const handleStart = (data) => {
    setCandidate(data);
    setView('interview');
  };

  const handleEndInterview = (history) => {
    setInterviewHistory(history);
    setView('results');
  };

  const handleRestart = () => {
    setCandidate(null); // Reset candidate data
    setInterviewHistory([]);
    setView('setup');
  };

  return (
    <div className="app-container">
      {view === 'setup' && (
        <SetupView onStart={handleStart} />
      )}

      {view === 'interview' && candidate && (
        <InterviewView
          candidate={candidate}
          apiKey={API_KEY}
          onEnd={handleEndInterview}
        />
      )}

      {view === 'results' && (
          <ResultsView
          messages={interviewHistory}
          candidate={candidate}
          apiKey={API_KEY}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}

export default App;
