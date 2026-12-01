import { promises as fs } from 'fs';
import path from 'path';

export interface StudentProfile {
  id: string;
  name: string;
  university: string;
  degree: string;
  targetField: string;
  jobField: string;
  targetCompany: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  language: 'English' | 'Bilingual';
  cvContent?: string;
  cvSkills?: string[];
  cvProjectSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobRole {
  id: string;
  name: string;
  description: string;
  keySkills: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewSession {
  id: string;
  studentId: string;
  jobField: string;
  targetCompany: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  language: 'English' | 'Bilingual';
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  followUpQuestions: FollowUpQuestion[];
  evaluation?: SessionEvaluation;
  createdAt: string;
  completedAt?: string;
}

export interface InterviewQuestion {
  id: string;
  text: string;
  type: 'cv' | 'role' | 'company';
  isFollowUp: boolean;
  parentQuestionId?: string;
}

export interface InterviewAnswer {
  questionId: string;
  text: string;
  timestamp: string;
}

export interface FollowUpQuestion {
  questionId: string;
  followUpText: string;
  reason: string;
  answered: boolean;
  answer?: string;
}

export interface SessionEvaluation {
  overallScore: number;
  dimensions: {
    relevance: number;
    keywordCoverage: number;
    clarity: number;
    confidence: number;
    completeness: number;
  };
  feedback: string;
  idealAnswer: string;
  verificationCode: string;
}

export interface PlatformMetrics {
  totalStudents: number;
  totalSessions: number;
  averageScore: number;
  mostPracticedRoles: { role: string; count: number }[];
}

class Storage {
  private dataDir: string;
  private dbPath: string;
  
  constructor() {
    this.dataDir = path.join(process.cwd(), 'data');
    this.dbPath = path.join(this.dataDir, 'db.json');
  }
  
  private async ensureDataDir() {
    try {
      await fs.access(this.dataDir);
    } catch {
      await fs.mkdir(this.dataDir, { recursive: true });
    }
  }
  
  private async readDB(): Promise<any> {
    await this.ensureDataDir();
    
    try {
      const data = await fs.readFile(this.dbPath, 'utf-8');
      return JSON.parse(data);
    } catch {
      // Initialize with default data
      const defaultData = {
        students: [],
        jobRoles: [
          {
            id: '1',
            name: 'Software Engineer',
            description: 'Develop and maintain software applications',
            keySkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Python'],
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '2',
            name: 'AI/Data Engineer',
            description: 'Build AI/ML models and data pipelines',
            keySkills: ['Python', 'TensorFlow', 'PyTorch', 'SQL', 'Data Analysis'],
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '3',
            name: 'Banking Officer',
            description: 'Handle banking operations and customer service',
            keySkills: ['Finance', 'Customer Service', 'Banking Software', 'Compliance'],
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          {
            id: '4',
            name: 'Telecom Engineer',
            description: 'Design and maintain telecommunications networks',
            keySkills: ['Networking', 'Telecom Protocols', 'Linux', 'Python', 'Troubleshooting'],
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        ],
        sessions: [],
        metrics: {
          totalStudents: 0,
          totalSessions: 0,
          averageScore: 0,
          mostPracticedRoles: []
        }
      };
      
      await this.writeDB(defaultData);
      return defaultData;
    }
  }
  
  private async writeDB(data: any) {
    await this.ensureDataDir();
    await fs.writeFile(this.dbPath, JSON.stringify(data, null, 2), 'utf-8');
  }
  
  // Student Profile Operations
  async saveStudentProfile(profile: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<StudentProfile> {
    const db = await this.readDB();
    const newProfile: StudentProfile = {
      ...profile,
      id: `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    db.students.push(newProfile);
    
    // Update metrics
    db.metrics.totalStudents = db.students.length;
    await this.writeDB(db);
    
    return newProfile;
  }
  
  async getStudentProfile(studentId: string): Promise<StudentProfile | null> {
    const db = await this.readDB();
    return db.students.find((s: StudentProfile) => s.id === studentId) || null;
  }
  
  async updateStudentProfile(studentId: string, updates: Partial<StudentProfile>): Promise<StudentProfile | null> {
    const db = await this.readDB();
    const index = db.students.findIndex((s: StudentProfile) => s.id === studentId);
    
    if (index === -1) return null;
    
    db.students[index] = {
      ...db.students[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await this.writeDB(db);
    return db.students[index];
  }
  
  // Job Role Operations
  async getJobRoles(activeOnly: boolean = true): Promise<JobRole[]> {
    const db = await this.readDB();
    if (activeOnly) {
      return db.jobRoles.filter((role: JobRole) => role.isActive);
    }
    return db.jobRoles;
  }
  
  async createJobRole(role: Omit<JobRole, 'id' | 'createdAt' | 'updatedAt'>): Promise<JobRole> {
    const db = await this.readDB();
    const newRole: JobRole = {
      ...role,
      id: `role_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    db.jobRoles.push(newRole);
    await this.writeDB(db);
    
    return newRole;
  }
  
  async updateJobRole(roleId: string, updates: Partial<JobRole>): Promise<JobRole | null> {
    const db = await this.readDB();
    const index = db.jobRoles.findIndex((r: JobRole) => r.id === roleId);
    
    if (index === -1) return null;
    
    db.jobRoles[index] = {
      ...db.jobRoles[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await this.writeDB(db);
    return db.jobRoles[index];
  }
  
  async deleteJobRole(roleId: string): Promise<boolean> {
    const db = await this.readDB();
    const index = db.jobRoles.findIndex((r: JobRole) => r.id === roleId);
    
    if (index === -1) return false;
    
    db.jobRoles.splice(index, 1);
    await this.writeDB(db);
    
    return true;
  }
  
  // Interview Session Operations
  async createInterviewSession(session: Omit<InterviewSession, 'id' | 'createdAt' | 'answers' | 'followUpQuestions' | 'evaluation'>): Promise<InterviewSession> {
    const db = await this.readDB();
    const newSession: InterviewSession = {
      ...session,
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      answers: [],
      followUpQuestions: [],
      createdAt: new Date().toISOString()
    };
    
    db.sessions.push(newSession);
    
    // Update metrics
    db.metrics.totalSessions = db.sessions.length;
    db.metrics.mostPracticedRoles = this.calculateMostPracticedRoles(db.sessions);
    await this.writeDB(db);
    
    return newSession;
  }
  
  async getInterviewSession(sessionId: string): Promise<InterviewSession | null> {
    const db = await this.readDB();
    return db.sessions.find((s: InterviewSession) => s.id === sessionId) || null;
  }
  
  async updateInterviewSession(sessionId: string, updates: Partial<InterviewSession>): Promise<InterviewSession | null> {
    const db = await this.readDB();
    const index = db.sessions.findIndex((s: InterviewSession) => s.id === sessionId);
    
    if (index === -1) return null;
    
    db.sessions[index] = {
      ...db.sessions[index],
      ...updates,
    };
    
    if (updates.evaluation?.overallScore) {
      db.metrics.averageScore = this.calculateAverageScore(db.sessions);
    }
    
    await this.writeDB(db);
    return db.sessions[index];
  }
  
  async getStudentSessions(studentId: string): Promise<InterviewSession[]> {
    const db = await this.readDB();
    return db.sessions.filter((s: InterviewSession) => s.studentId === studentId);
  }
  
  // Metrics Operations
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    const db = await this.readDB();
    return db.metrics;
  }
  
  // Helper methods
  private calculateMostPracticedRoles(sessions: InterviewSession[]): { role: string; count: number }[] {
    const roleCounts: Record<string, number> = {};
    
    sessions.forEach(session => {
      roleCounts[session.jobField] = (roleCounts[session.jobField] || 0) + 1;
    });
    
    return Object.entries(roleCounts)
      .map(([role, count]) => ({ role, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }
  
  private calculateAverageScore(sessions: InterviewSession[]): number {
    const evaluatedSessions = sessions.filter(s => s.evaluation?.overallScore !== undefined);
    if (evaluatedSessions.length === 0) return 0;
    
    const total = evaluatedSessions.reduce((sum, session) => 
      sum + (session.evaluation?.overallScore || 0), 0
    );
    
    return Math.round(total / evaluatedSessions.length);
  }
}

export const storage = new Storage();