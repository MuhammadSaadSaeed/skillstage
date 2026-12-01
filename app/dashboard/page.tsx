'use client';

import { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Award, Download, Calendar, BarChart, CheckCircle } from 'lucide-react';

interface Session {
  id: string;
  jobField: string;
  targetCompany: string;
  createdAt: string;
  completedAt?: string;
  evaluation?: {
    overallScore: number;
    dimensions: {
      relevance: number;
      keywordCoverage: number;
      clarity: number;
      confidence: number;
      completeness: number;
    };
    feedback: string;
    verificationCode: string;
  };
}

interface DimensionAverages {
  relevance: number;
  keywordCoverage: number;
  clarity: number;
  confidence: number;
  completeness: number;
}

export default function DashboardPage() {
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [dimensionAverages, setDimensionAverages] = useState<DimensionAverages>({
    relevance: 0,
    keywordCoverage: 0,
    clarity: 0,
    confidence: 0,
    completeness: 0,
  });
  const [showCertificate, setShowCertificate] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    // Load profile
    const profile = localStorage.getItem('skillstage_profile');
    if (profile) {
      setStudentProfile(JSON.parse(profile));
    }

    // Load sessions (in real app, this would be from API)
    const savedSessions = localStorage.getItem('skillstage_sessions') || '[]';
    const sessionsData: Session[] = JSON.parse(savedSessions);
    setSessions(sessionsData);

    // Calculate dimension averages
    if (sessionsData.length > 0) {
      const evaluatedSessions = sessionsData.filter(s => s.evaluation);
      if (evaluatedSessions.length > 0) {
        const averages = evaluatedSessions.reduce((acc, session) => {
          if (session.evaluation) {
            acc.relevance += session.evaluation.dimensions.relevance;
            acc.keywordCoverage += session.evaluation.dimensions.keywordCoverage;
            acc.clarity += session.evaluation.dimensions.clarity;
            acc.confidence += session.evaluation.dimensions.confidence;
            acc.completeness += session.evaluation.dimensions.completeness;
          }
          return acc;
        }, { relevance: 0, keywordCoverage: 0, clarity: 0, confidence: 0, completeness: 0 });

        const count = evaluatedSessions.length;
        setDimensionAverages({
          relevance: Math.round(averages.relevance / count),
          keywordCoverage: Math.round(averages.keywordCoverage / count),
          clarity: Math.round(averages.clarity / count),
          confidence: Math.round(averages.confidence / count),
          completeness: Math.round(averages.completeness / count),
        });
      }
    }
  };

  const getBestSession = () => {
    return sessions
      .filter(s => s.evaluation)
      .sort((a, b) => (b.evaluation?.overallScore || 0) - (a.evaluation?.overallScore || 0))[0];
  };

  const getStrongestDimension = () => {
    const entries = Object.entries(dimensionAverages);
    return entries.sort(([, a], [, b]) => b - a)[0];
  };

  const getWeakestDimension = () => {
    const entries = Object.entries(dimensionAverages);
    return entries.sort(([, a], [, b]) => a - b)[0];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const handleDownloadCertificate = (session: Session) => {
    if (!session.evaluation) return;
    
    const certificateContent = `
      Interview Ready Certificate
      ===========================
      
      This certifies that
      ${studentProfile?.name || 'Student'}
      
      has successfully completed an AI-powered interview practice session
      for the position of ${session.jobField}
      targeting ${session.targetCompany}
      
      Overall Score: ${session.evaluation.overallScore}%
      Date: ${formatDate(session.completedAt || session.createdAt)}
      
      Verification Code: ${session.evaluation.verificationCode}
      
      SkillStage AI - Empowering Pakistani Students
    `;

    const blob = new Blob([certificateContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillstage-certificate-${session.evaluation.verificationCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderCertificateModal = () => {
    if (!showCertificate) return null;
    
    const session = sessions.find(s => s.id === showCertificate);
    if (!session || !session.evaluation) return null;

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-secondary/95 backdrop-blur-sm rounded-xl p-8 max-w-2xl w-full">
          <div className="text-center border-2 border-primary rounded-lg p-8">
            <Trophy className="mx-auto mb-4 text-primary" size={48} />
            <h2 className="text-3xl font-bold mb-2">Interview Ready Certificate</h2>
            <p className="text-muted-foreground mb-6">SkillStage AI Excellence Award</p>
            
            <div className="my-8 py-4 border-y border-border">
              <p className="text-lg mb-2">This certifies that</p>
              <p className="text-2xl font-bold text-primary mb-2">
                {studentProfile?.name || 'Student'}
              </p>
              <p className="text-muted-foreground">
                has demonstrated exceptional interview skills for
              </p>
              <p className="text-xl font-semibold mt-2">
                {session.jobField} at {session.targetCompany}
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Overall Score</p>
                <p className="text-4xl font-bold">{session.evaluation.overallScore}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Date</p>
                <p className="text-xl font-semibold">{formatDate(session.completedAt || session.createdAt)}</p>
              </div>
            </div>
            
            <div className="bg-secondary p-4 rounded-lg mb-6">
              <p className="text-sm text-muted-foreground">Verification Code</p>
              <p className="text-lg font-mono">{session.evaluation.verificationCode}</p>
            </div>
            
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => handleDownloadCertificate(session)}
                className="flex items-center space-x-2 px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
              >
                <Download size={18} />
                <span>Download Certificate</span>
              </button>
              <button
                onClick={() => setShowCertificate(null)}
                className="px-6 py-2 bg-secondary hover:bg-secondary/80 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!studentProfile) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <h1 className="text-3xl font-bold mb-6">Progress Dashboard</h1>
        <p className="text-muted-foreground mb-8">
          Please complete your profile setup to view your progress dashboard
        </p>
        <a
          href="/"
          className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
        >
          Go to Profile Setup →
        </a>
      </div>
    );
  }

  const totalSessions = sessions.length;
  const completedSessions = sessions.filter(s => s.evaluation).length;
  const averageScore = sessions.filter(s => s.evaluation).reduce((acc, s) => acc + (s.evaluation?.overallScore || 0), 0) / completedSessions || 0;
  const bestSession = getBestSession();
  const [strongestDimName, strongestDimValue] = getStrongestDimension();
  const [weakestDimName, weakestDimValue] = getWeakestDimension();

  return (
    <div className="max-w-6xl mx-auto">
      {renderCertificateModal()}
      
      <h1 className="text-3xl font-bold mb-8">Progress Dashboard</h1>
      
      {/* Profile Summary */}
      <div className="bg-secondary/50 rounded-xl p-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold mb-2">{studentProfile.name}</h2>
            <p className="text-muted-foreground">
              {studentProfile.degree} • {studentProfile.university}
            </p>
            <p className="text-muted-foreground">
              Targeting {studentProfile.jobField} at {studentProfile.targetCompany}
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <button
              onClick={() => window.location.href = '/'}
              className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg"
            >
              Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Sessions</p>
              <p className="text-3xl font-bold">{totalSessions}</p>
            </div>
            <Calendar className="text-primary" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-3xl font-bold">{completedSessions}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Average Score</p>
              <p className="text-3xl font-bold">{Math.round(averageScore)}%</p>
            </div>
            <TrendingUp className="text-blue-500" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Best Score</p>
              <p className="text-3xl font-bold">{bestSession?.evaluation?.overallScore || 0}%</p>
            </div>
            <Trophy className="text-yellow-500" size={32} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Dimension Analysis */}
        <div className="lg:col-span-2">
          <div className="bg-secondary/50 rounded-xl p-6 mb-8">
            <div className="flex items-center space-x-3 mb-6">
              <BarChart className="text-primary" size={24} />
              <h2 className="text-xl font-semibold">Performance by Dimension</h2>
            </div>
            
            <div className="space-y-4">
              {Object.entries(dimensionAverages).map(([dimension, score]) => (
                <div key={dimension}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize">{dimension.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span>{score}/10</span>
                  </div>
                  <div className="h-3 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-500"
                      style={{ width: `${score * 10}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                <h3 className="font-semibold text-green-400 mb-1">Strongest Area</h3>
                <p className="text-sm capitalize">{strongestDimName.replace(/([A-Z])/g, ' $1').trim()}</p>
                <p className="text-2xl font-bold">{strongestDimValue}/10</p>
              </div>
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                <h3 className="font-semibold text-red-400 mb-1">Needs Improvement</h3>
                <p className="text-sm capitalize">{weakestDimName.replace(/([A-Z])/g, ' $1').trim()}</p>
                <p className="text-2xl font-bold">{weakestDimValue}/10</p>
              </div>
            </div>
          </div>

          {/* Session History */}
          <div className="bg-secondary/50 rounded-xl p-6">
            <h2 className="text-xl font-semibold mb-6">Session History</h2>
            
            {sessions.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No practice sessions yet</p>
                <a
                  href="/interview"
                  className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                >
                  Start Your First Session
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div key={session.id} className="bg-secondary rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold">{session.jobField}</h3>
                        <p className="text-sm text-muted-foreground">{session.targetCompany}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDate(session.createdAt)}
                        </p>
                      </div>
                      
                      <div className="text-right">
                        {session.evaluation ? (
                          <>
                            <p className="text-xl font-bold">{session.evaluation.overallScore}%</p>
                            {session.evaluation.overallScore >= 80 && (
                              <button
                                onClick={() => setShowCertificate(session.id)}
                                className="flex items-center space-x-1 text-sm text-primary hover:text-primary/80 mt-2"
                              >
                                <Award size={14} />
                                <span>View Certificate</span>
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-yellow-500">In Progress</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Certificates & Achievements */}
        <div>
          <div className="bg-secondary/50 rounded-xl p-6 sticky top-8">
            <div className="flex items-center space-x-3 mb-6">
              <Award className="text-primary" size={24} />
              <h2 className="text-xl font-semibold">Certificates</h2>
            </div>
            
            {sessions.filter(s => s.evaluation && s.evaluation.overallScore >= 80).length === 0 ? (
              <div className="text-center py-8">
                <Award className="mx-auto mb-4 text-muted-foreground" size={48} />
                <p className="text-muted-foreground">
                  Score 80% or higher in a practice session to earn your first certificate
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions
                  .filter(s => s.evaluation && s.evaluation.overallScore >= 80)
                  .map((session) => (
                    <div key={session.id} className="bg-secondary rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <Trophy className="text-yellow-500" size={20} />
                        <span className="text-sm font-medium text-yellow-500">
                          {session.evaluation?.overallScore}% Score
                        </span>
                      </div>
                      <h3 className="font-semibold mb-1">{session.jobField}</h3>
                      <p className="text-sm text-muted-foreground mb-3">{session.targetCompany}</p>
                      <button
                        onClick={() => handleDownloadCertificate(session)}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-primary/20 text-primary hover:bg-primary/30 rounded-lg text-sm"
                      >
                        <Download size={14} />
                        <span>Download Certificate</span>
                      </button>
                    </div>
                  ))}
              </div>
            )}

            {/* Progress Tips */}
            <div className="mt-8 pt-6 border-t border-border">
              <h3 className="font-semibold mb-3">Improvement Tips</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-primary rounded-full mt-1.5 mr-2 flex-shrink-0" />
                  <span>Practice regularly to build confidence</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-primary rounded-full mt-1.5 mr-2 flex-shrink-0" />
                  <span>Review model answers after each session</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-primary rounded-full mt=1.5 mr-2 flex-shrink-0" />
                  <span>Focus on your weakest dimension in next practice</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-primary rounded-full mt-1.5 mr-2 flex-shrink-0" />
                  <span>Try different job roles and companies</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}