'use client';

import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, SkipForward, AlertCircle, CheckCircle, MessageSquare, Camera, CameraOff, Volume2, Type } from 'lucide-react';

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionResult {
  [index: number]: SpeechRecognitionAlternative;
  length: number;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface Question {
  id: string;
  text: string;
  type: string;
  isFollowUp: boolean;
}

interface InterviewSession {
  id: string;
  questions: Question[];
  answers: { questionId: string; text: string; timestamp: string }[];
  followUpQuestions: any[];
  evaluation?: any;
}

export default function InterviewRoom() {
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [followUpQuestion, setFollowUpQuestion] = useState('');
  const [followUpReason, setFollowUpReason] = useState('');
  const [evaluation, setEvaluation] = useState<any>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [interviewMode, setInterviewMode] = useState<'text' | 'speaking'>('speaking');
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    // Check for CV data from multiple sources
    const checkCVData = async () => {
      let cvDataFound = false;
      
      // 1. First check localStorage for CV session
      const cvSession = localStorage.getItem('skillstage_cv_session');
      if (cvSession) {
        console.log('CV session found in localStorage');
        cvDataFound = true;
      }
      
      // 2. Check if we have a profile with CV data in localStorage
      const profile = localStorage.getItem('skillstage_profile');
      if (profile) {
        const profileData = JSON.parse(profile);
        if (profileData.cvSkills || profileData.cvProjectSummary) {
          console.log('CV data found in profile');
          cvDataFound = true;
        }
      }
      
      // 3. Try to fetch from backend as fallback
      if (!cvDataFound && profile) {
        try {
          const profileData = JSON.parse(profile);
          const response = await fetch(`/api/profile?studentId=${profileData.id}`);
          if (response.ok) {
            const result = await response.json();
            if (result.success && result.profile && (result.profile.cvSkills || result.profile.cvProjectSummary)) {
              console.log('CV data found in backend');
              cvDataFound = true;
              
              // Update localStorage with backend data
              localStorage.setItem('skillstage_profile', JSON.stringify(result.profile));
            }
          }
        } catch (error) {
          console.error('Failed to fetch profile from backend:', error);
        }
      }
      
      if (!cvDataFound) {
        alert('Please upload your CV first on the setup page. You can use the "Use Sample CS Student CV" button for quick testing.');
        window.location.href = '/';
        return;
      }
      
      console.log('CV data verified, proceeding to interview');
    };
    
    checkCVData();

    // Check for existing interview session in localStorage
    const savedSession = localStorage.getItem('skillstage_session');
    if (savedSession) {
      try {
        const sessionData = JSON.parse(savedSession);
        setSession(sessionData);
        setIsSessionActive(true);
      } catch (error) {
        console.error('Failed to parse saved session:', error);
      }
    }
    
    // Initialize speech recognition if available
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((result: any) => result[0])
            .map((result) => result.transcript)
            .join('');
          setAnswer(transcript);
        };
        
        recognition.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
        };
        
        recognitionRef.current = recognition;
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (speechRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startInterview = async () => {
    // First, ensure we have CV data
    const cvSession = localStorage.getItem('skillstage_cv_session');
    if (!cvSession) {
      alert('CV data not found. Please upload your CV first on the setup page.');
      window.location.href = '/';
      return;
    }

    const profile = localStorage.getItem('skillstage_profile');
    if (!profile) {
      alert('Please complete your profile setup first.');
      window.location.href = '/';
      return;
    }

    const profileData = JSON.parse(profile);
    const cvData = JSON.parse(cvSession);
    
    try {
      // Ensure we have CV skills and project for the interview with robust fallbacks
      let cvSkills = cvData.skills || profileData.cvSkills || [];
      let cvProject = cvData.mainProject || cvData.projectSummary || profileData.cvProjectSummary || 'CV project details';
      
      // Debug log to see what data we have
      console.log('CV Data for interview:', {
        cvDataSkills: cvData.skills,
        cvDataMainProject: cvData.mainProject,
        cvDataProjectSummary: cvData.projectSummary,
        profileCvSkills: profileData.cvSkills,
        profileCvProjectSummary: profileData.cvProjectSummary,
        finalSkills: cvSkills,
        finalProject: cvProject
      });
      
      // More forgiving validation - allow interviews even with minimal data
      if (cvSkills.length === 0) {
        // If no skills detected, use default skills based on job field
        const defaultSkills = getDefaultSkillsForField(cvData.jobField || profileData.jobField);
        cvSkills = [...defaultSkills];
        console.log('Using default skills:', defaultSkills);
      }
      
      if (!cvProject || cvProject.trim().length < 5) {
        cvProject = 'Sample project demonstrating technical skills and problem-solving abilities';
        console.log('Using default project description');
      }
      
      console.log('Starting interview with:', { cvSkills, cvProject });
      
      const response = await fetch('/api/interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          studentId: profileData.id,
          cvSkills,
          cvProject 
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        setSession(result.session);
        setIsSessionActive(true);
        localStorage.setItem('skillstage_session', JSON.stringify(result.session));
        console.log('Interview session started successfully');
      } else {
        alert('Failed to start interview: ' + (result.error || 'Unknown error'));
      }
    } catch (error: any) {
      console.error('Interview start error:', error);
      alert(`Failed to start interview session: ${error.message}`);
    }
  };

  const submitAnswer = async (skipFollowUp: boolean = false) => {
    if (!session || !answer.trim()) return;

    setIsSubmitting(true);
    
    try {
      const payload = {
        sessionId: session.id,
        questionId: session.questions[currentQuestionIndex].id,
        answer: answer.trim(),
        isFollowUp: skipFollowUp && showFollowUp
      };

      const response = await fetch('/api/interview/submit-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      
      if (result.success) {
        if (result.status === 'needs_followup' && !skipFollowUp) {
          // Show follow-up question
          setShowFollowUp(true);
          setFollowUpQuestion(result.followUpQuestion);
          setFollowUpReason(result.reason);
          setEvaluation(null);
        } else {
          // Move to next question or show evaluation
          setEvaluation(result.evaluation);
          setShowFollowUp(false);
          
          if (result.session) {
            setSession(result.session);
            localStorage.setItem('skillstage_session', JSON.stringify(result.session));
          }

          if (currentQuestionIndex < session.questions.length - 1) {
            setTimeout(() => {
              setCurrentQuestionIndex(prev => prev + 1);
              setAnswer('');
              setEvaluation(null);
            }, 2000);
          } else {
            // Interview completed
            setIsSessionActive(false);
            alert('Interview completed! Check your dashboard for detailed evaluation.');
          }
        }
      } else {
        alert('Failed to submit answer: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Submit answer error:', error);
      alert('Failed to submit answer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCamera = async () => {
    if (!isCameraOn) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 640, height: 480 } 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsCameraOn(true);
        }
      } catch (error) {
        console.error('Camera error:', error);
        alert('Could not access camera. Please check permissions.');
      }
    } else {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setIsCameraOn(false);
    }
  };

  // Helper function to get default skills based on job field
  const getDefaultSkillsForField = (jobField: string): string[] => {
    const skillMap: Record<string, string[]> = {
      'Software Engineer': ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 'Git'],
      'AI/Data Engineer': ['Python', 'TensorFlow', 'PyTorch', 'SQL', 'Data Analysis', 'Machine Learning'],
      'Banking Officer': ['Finance', 'Customer Service', 'Banking Software', 'Compliance', 'Communication'],
      'Telecom Engineer': ['Networking', 'Telecom Protocols', 'Linux', 'Python', 'Troubleshooting'],
      'default': ['Problem Solving', 'Communication', 'Teamwork', 'Adaptability', 'Technical Skills']
    };
    
    return skillMap[jobField] || skillMap.default;
  };

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition not supported in this browser. Please use Chrome.');
      return;
    }
    
    if (!isRecording) {
      recognitionRef.current.start();
      setIsRecording(true);
    } else {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const speakQuestion = () => {
    if (!session || currentQuestionIndex >= session.questions.length) return;
    
    const question = showFollowUp ? followUpQuestion : session.questions[currentQuestionIndex].text;
    
    if (speechRef.current) {
      window.speechSynthesis.cancel();
    }
    
    speechRef.current = new SpeechSynthesisUtterance(question);
    speechRef.current.lang = 'en-US';
    speechRef.current.rate = 0.9;
    speechRef.current.pitch = 1;
    
    speechRef.current.onstart = () => setIsSpeaking(true);
    speechRef.current.onend = () => setIsSpeaking(false);
    speechRef.current.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(speechRef.current);
  };

  const handleSkipFollowUp = () => {
    submitAnswer(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.key === 'Enter') {
      submitAnswer();
    }
  };

  if (!isSessionActive) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <h1 className="text-3xl font-bold mb-6">AI Interview Practice Room</h1>
        <p className="text-muted-foreground mb-8">
          Get ready for a realistic interview experience with adaptive counter-questions
        </p>
        
        <div className="bg-secondary/50 rounded-xl p-8 mb-8">
          <h2 className="text-xl font-semibold mb-4">How it works:</h2>
          <ul className="space-y-3 text-left max-w-2xl mx-auto">
            <li className="flex items-start">
              <CheckCircle className="text-primary mr-3 mt-1 flex-shrink-0" size={20} />
              <span>5 AI-generated questions tailored to your CV and target company</span>
            </li>
            <li className="flex items-start">
              <CheckCircle className="text-primary mr-3 mt-1 flex-shrink-0" size={20} />
              <span>Counter-questions when your answer needs improvement (completeness &lt; 6/10)</span>
            </li>
            <li className="flex items-start">
              <CheckCircle className="text-primary mr-3 mt-1 flex-shrink-0" size={20} />
              <span>5-dimension evaluation: Relevance, Keywords, Clarity, Confidence, Completeness</span>
            </li>
            <li className="flex items-start">
              <CheckCircle className="text-primary mr-3 mt-1 flex-shrink-0" size={20} />
              <span>Constructive feedback and ideal model answers</span>
            </li>
          </ul>
        </div>

        <button
          onClick={startInterview}
          className="px-8 py-4 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-lg font-semibold"
        >
          Start Practice Interview
        </button>
      </div>
    );
  }

  if (!session) return null;

  const currentQuestion = session.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / session.questions.length) * 100;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold">Interview Practice</h1>
          <div className="text-sm text-muted-foreground">
            Question {currentQuestionIndex + 1} of {session.questions.length}
          </div>
        </div>
        
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column - Question and progress */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-secondary/50 rounded-xl p-6">
            <div className="flex items-start space-x-3">
              <MessageSquare className="text-primary mt-1 flex-shrink-0" size={24} />
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      currentQuestion.type === 'cv' 
                        ? 'bg-blue-500/20 text-blue-400' 
                        : currentQuestionIndex === 0
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-purple-500/20 text-purple-400'
                    }`}>
                      {currentQuestionIndex === 0 ? 'Introduction' : currentQuestion.type === 'cv' ? 'CV Question' : 'Role Question'}
                    </span>
                    {showFollowUp && (
                      <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-medium">
                        Follow-up Needed
                      </span>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={speakQuestion}
                      disabled={isSpeaking}
                      className={`p-2 rounded-lg ${isSpeaking ? 'bg-green-500/20 text-green-400' : 'bg-secondary hover:bg-secondary/80'}`}
                      title="Read question aloud"
                    >
                      <Volume2 size={18} />
                    </button>
                  </div>
                </div>
                <h2 className="text-xl font-semibold mb-4">
                  {showFollowUp ? followUpQuestion : currentQuestion.text}
                </h2>
                
                {showFollowUp && followUpReason && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="text-yellow-500 mr-2 mt-0.5 flex-shrink-0" size={18} />
                      <p className="text-sm text-yellow-400">{followUpReason}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Answer input area */}
          <div className="bg-secondary/50 rounded-xl p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex space-x-2">
                <button
                  onClick={() => setInterviewMode('speaking')}
                  className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
                    interviewMode === 'speaking' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary hover:bg-secondary/80'
                  }`}
                >
                  <Mic size={18} />
                  <span>Speaking Mode</span>
                </button>
                <button
                  onClick={() => setInterviewMode('text')}
                  className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
                    interviewMode === 'text' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary hover:bg-secondary/80'
                  }`}
                >
                  <Type size={18} />
                  <span>Text Mode</span>
                </button>
              </div>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={toggleCamera}
                  className={`p-2 rounded-lg ${
                    isCameraOn 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-secondary hover:bg-secondary/80'
                  }`}
                  title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
                >
                  {isCameraOn ? <CameraOff size={18} /> : <Camera size={18} />}
                </button>
                {interviewMode === 'speaking' && (
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                      isRecording 
                        ? 'bg-red-500/20 text-red-400' 
                        : 'bg-secondary hover:bg-secondary/80'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff size={18} />
                        <span>Stop Recording</span>
                      </>
                    ) : (
                      <>
                        <Mic size={18} />
                        <span>Start Voice Input</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {isCameraOn && (
              <div className="mb-4">
                <div className="relative w-full h-48 bg-black rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 right-2 px-2 py-1 bg-red-500/80 rounded text-xs">
                    LIVE
                  </div>
                </div>
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                interviewMode === 'speaking' 
                  ? "Speak your answer or type here... (Speech will auto-transcribe)" 
                  : "Type your answer here... (Ctrl+Enter to submit)"
              }
              className="w-full h-48 bg-secondary border border-border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              disabled={isSubmitting}
            />

            <div className="flex justify-between items-center mt-4">
              <div className="text-sm text-muted-foreground">
                {answer.length} characters • {interviewMode === 'speaking' ? 'Speaking Mode' : 'Text Mode'}
              </div>
              <div className="flex space-x-3">
                {showFollowUp && (
                  <button
                    onClick={handleSkipFollowUp}
                    disabled={isSubmitting}
                    className="flex items-center space-x-2 px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <SkipForward size={18} />
                    <span>Skip Follow-up</span>
                  </button>
                )}
                <button
                  onClick={() => submitAnswer()}
                  disabled={isSubmitting || !answer.trim()}
                  className="flex items-center space-x-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                      <span>Evaluating...</span>
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      <span>Submit Answer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right column - Evaluation and tips */}
        <div className="space-y-6">
          {evaluation && (
            <div className="bg-secondary/50 rounded-xl p-6">
              <h3 className="font-semibold mb-4">Evaluation</h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Relevance</span>
                    <span>{evaluation.dimensions.relevance}/10</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500"
                      style={{ width: `${evaluation.dimensions.relevance * 10}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Keyword Coverage</span>
                    <span>{evaluation.dimensions.keywordCoverage}/10</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500"
                      style={{ width: `${evaluation.dimensions.keywordCoverage * 10}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Clarity</span>
                    <span>{evaluation.dimensions.clarity}/10</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500"
                      style={{ width: `${evaluation.dimensions.clarity * 10}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Confidence</span>
                    <span>{evaluation.dimensions.confidence}/10</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-yellow-500"
                      style={{ width: `${evaluation.dimensions.confidence * 10}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Completeness</span>
                    <span>{evaluation.dimensions.completeness}/10</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-500"
                      style={{ width: `${evaluation.dimensions.completeness * 10}%` }}
                    />
                  </div>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-sm">{evaluation.feedback}</p>
              </div>
            </div>
          )}

          <div className="bg-secondary/50 rounded-xl p-6">
            <h3 className="font-semibold mb-3">Interview Tips</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" size={16} />
                <span>Be specific about your projects and experiences</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" size={16} />
                <span>Use STAR method: Situation, Task, Action, Result</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" size={16} />
                <span>Mention relevant technologies and frameworks</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" size={16} />
                <span>Connect your answers to the target company</span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="text-primary mr-2 mt-0.5 flex-shrink-0" size={16} />
                <span>Speak clearly and confidently</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}