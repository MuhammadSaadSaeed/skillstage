import Groq from 'groq-sdk';
import { StudentProfile } from './storage';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || '',
});

export class AIService {
  private static model = 'llama-3.3-70b-versatile';
  
  static async extractCVInfo(cvText: string): Promise<{
    skills: string[];
    projectSummary: string;
  }> {
    const prompt = `
    Extract the following information from this CV:
    
    CV Content:
    ${cvText.substring(0, 3000)}
    
    Please extract:
    1. Key technical skills (maximum 8, as an array)
    2. A brief summary of their main project (2-3 sentences)
    
    Return in JSON format:
    {
      "skills": ["skill1", "skill2", ...],
      "projectSummary": "brief summary here"
    }
    `;
    
    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a CV parser. Extract structured information from CVs.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.3,
        response_format: { type: 'json_object' }
      });
      
      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      return {
        skills: result.skills || [],
        projectSummary: result.projectSummary || 'No project information found.'
      };
    } catch (error) {
      console.error('Error extracting CV info:', error);
      return {
        skills: [],
        projectSummary: 'Error extracting project information.'
      };
    }
  }

  static async analyzeCVWithATS(cvText: string, jobField: string, targetCompany: string): Promise<{
    atsScore: number;
    skills: string[];
    mainProject: string;
    suggestions: string[];
  }> {
    const prompt = `
    Analyze this CV for the role of ${jobField} at ${targetCompany || 'a Pakistani company'}.
    
    CV Content:
    ${cvText.substring(0, 4000)}
    
    Please provide:
    1. ATS Score (0-100): How well the CV passes Applicant Tracking Systems for this specific role
    2. Key skills detected (array of 6-8 most relevant skills)
    3. Main project summary (2-3 sentences highlighting the most impressive project)
    4. Improvement suggestions (3-4 actionable, field-specific suggestions to improve this CV)
    
    For ATS Score: Consider keyword matching, formatting, relevance to ${jobField}, and professional presentation.
    
    Return in JSON format:
    {
      "atsScore": 75,
      "skills": ["skill1", "skill2", ...],
      "mainProject": "project summary here",
      "suggestions": ["suggestion1", "suggestion2", ...]
    }
    `;
    
    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert CV reviewer specializing in ATS optimization and Pakistani job market.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.4,
        response_format: { type: 'json_object' }
      });
      
      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      return {
        atsScore: result.atsScore || 65,
        skills: result.skills || [],
        mainProject: result.mainProject || 'No major project detected.',
        suggestions: result.suggestions || ['Add more technical details', 'Quantify achievements', 'Tailor to specific role']
      };
    } catch (error) {
      console.error('Error analyzing CV with ATS:', error);
      return {
        atsScore: 65,
        skills: [],
        mainProject: 'Error analyzing projects.',
        suggestions: ['Please try uploading again', 'Ensure CV is in clear format', 'Check file size and content']
      };
    }
  }
  
  static async generateInterviewQuestions(profile: StudentProfile, cvSkills: string[], cvProjectSummary: string): Promise<string[]> {
    const prompt = `
    Generate 5 interview questions for a Pakistani student interviewing for ${profile.jobField} role at ${profile.targetCompany}.
    
    Student Profile:
    - Name: ${profile.name}
    - University: ${profile.university}
    - Degree: ${profile.degree}
    - Target Field: ${profile.targetField}
    
    CV Information:
    - Key Skills: ${cvSkills.join(', ')}
    - Main Project: ${cvProjectSummary}
    
    Interview Settings:
    - Difficulty: ${profile.difficulty}
    - Language: ${profile.language}
    
    Requirements:
    1. Generate exactly 5 questions
    2. Question 1 MUST be: "Tell me about yourself, your background, and why you are interested in this role" (candidate introduction)
    3. Questions 2-3 should specifically probe their CV project and skills ("Tell me about your main project...", "How did you use ${cvSkills[0] || 'your technical skills'} in that project?")
    4. Questions 4-5 should be tailored to the Pakistani company and role ("How would you approach... at ${profile.targetCompany}?", "What challenges specific to ${profile.targetCompany} do you expect in this role?")
    5. Questions should match the difficulty level
    6. For bilingual option, mix English with some Urdu phrases where appropriate
    
    Return as a JSON array of strings:
    ["question1", "question2", "question3", "question4", "question5"]
    `;
    
    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert interview coach specializing in Pakistani job market.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.7,
        response_format: { type: 'json_object' }
      });
      
      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      return result.questions || Array(5).fill('Default interview question');
    } catch (error) {
      console.error('Error generating questions:', error);
      return Array(5).fill('Error generating question. Please try again.');
    }
  }
  
  static async evaluateAnswer(
    question: string,
    answer: string,
    isFollowUp: boolean = false,
    previousAnswer?: string
  ): Promise<{
    status: 'complete' | 'needs_followup';
    followUpQuestion?: string;
    reason?: string;
    evaluation?: {
      dimensions: {
        relevance: number;
        keywordCoverage: number;
        clarity: number;
        confidence: number;
        completeness: number;
      };
      feedback: string;
      idealAnswer: string;
    }
  }> {
    const prompt = `
    Evaluate this interview answer:
    
    Question: ${question}
    Answer: ${answer}
    ${previousAnswer ? `Previous Answer: ${previousAnswer}` : ''}
    
    First, assess completeness on a scale of 0-10. 
    If completeness < 6 AND this is the first answer (not a follow-up), then:
    - Return status: "needs_followup"
    - Generate a specific counter-question to probe the weak area
    - Explain the reason for the follow-up
    
    If completeness >= 6 OR this is a follow-up answer, then:
    - Return status: "complete"
    - Evaluate across 5 dimensions (0-10 each):
      1. Relevance: How well the answer addresses the question
      2. Keyword Coverage: Use of relevant technical/business terms
      3. Clarity: How clear and well-structured the answer is
      4. Confidence: How confident and assertive the answer sounds
      5. Completeness: How thorough and comprehensive the answer is
    - Provide constructive feedback
    - Provide an ideal model answer
    
    Return JSON format:
    {
      "status": "complete" | "needs_followup",
      "followUpQuestion": "string if needs_followup",
      "reason": "string if needs_followup",
      "evaluation": {
        "dimensions": {
          "relevance": 0-10,
          "keywordCoverage": 0-10,
          "clarity": 0-10,
          "confidence": 0-10,
          "completeness": 0-10
        },
        "feedback": "constructive feedback here",
        "idealAnswer": "model answer here"
      }
    }
    `;
    
    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a strict but fair interview evaluator for Pakistani students.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.5,
        response_format: { type: 'json_object' }
      });
      
      return JSON.parse(response.choices[0]?.message?.content || '{}');
    } catch (error) {
      console.error('Error evaluating answer:', error);
      return {
        status: 'complete',
        evaluation: {
          dimensions: {
            relevance: 5,
            keywordCoverage: 5,
            clarity: 5,
            confidence: 5,
            completeness: 5
          },
          feedback: 'Error in evaluation. Please try again.',
          idealAnswer: 'Model answer not available due to technical error.'
        }
      };
    }
  }
  
  static async generateCertificateContent(
    studentName: string,
    role: string,
    score: number,
    date: string,
    verificationCode: string
  ): Promise<{
    title: string;
    message: string;
    footer: string;
  }> {
    const prompt = `
    Generate certificate content for a Pakistani student who scored ${score}% in an interview for ${role}.
    
    Details:
    - Student: ${studentName}
    - Role: ${role}
    - Score: ${score}%
    - Date: ${date}
    - Verification Code: ${verificationCode}
    
    Return JSON format:
    {
      "title": "Certificate Title (e.g., 'Interview Excellence Award')",
      "message": "Main certificate text (2-3 sentences)",
      "footer": "Footer text with verification details"
    }
    `;
    
    try {
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You generate professional certificate content for educational achievements.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.3,
        response_format: { type: 'json_object' }
      });
      
      return JSON.parse(response.choices[0]?.message?.content || '{}');
    } catch (error) {
      console.error('Error generating certificate:', error);
      return {
        title: 'Interview Ready Certificate',
        message: `${studentName} has demonstrated proficiency in ${role} interview skills with a score of ${score}%.`,
        footer: `Verified on ${date}. Verification Code: ${verificationCode}`
      };
    }
  }
}