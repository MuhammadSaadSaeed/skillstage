import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/src/lib/storage';
import { AIService } from '@/src/lib/ai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { studentId, cvSkills, cvProject } = body;
    
    if (!studentId) {
      return NextResponse.json(
        { error: 'Missing studentId' },
        { status: 400 }
      );
    }
    
    // Get student profile
    const profile = await storage.getStudentProfile(studentId);
    if (!profile) {
      return NextResponse.json(
        { error: 'Student profile not found' },
        { status: 404 }
      );
    }
    
    // Use provided CV data or fall back to profile CV data
    const skillsToUse = cvSkills || profile.cvSkills || [];
    const projectToUse = cvProject || profile.cvProjectSummary || '';
    
    if (skillsToUse.length === 0 || !projectToUse) {
      return NextResponse.json(
        { error: 'CV information not found. Please upload CV first.' },
        { status: 400 }
      );
    }
    
    // Generate interview questions
    const questionsText = await AIService.generateInterviewQuestions(
      profile,
      skillsToUse,
      projectToUse
    );
    
    // Convert to interview questions structure
    const questions = questionsText.map((text, index) => ({
      id: `q_${Date.now()}_${index}`,
      text,
      type: (index < 2 ? 'cv' : 'role') as 'cv' | 'role' | 'company',
      isFollowUp: false
    }));
    
    // Create interview session
    const session = await storage.createInterviewSession({
      studentId,
      jobField: profile.jobField,
      targetCompany: profile.targetCompany,
      difficulty: profile.difficulty,
      language: profile.language,
      questions
    });
    
    return NextResponse.json({
      success: true,
      session,
      message: 'Interview session started successfully'
    });
    
  } catch (error) {
    console.error('Error starting interview:', error);
    return NextResponse.json(
      { error: 'Failed to start interview session' },
      { status: 500 }
    );
  }
}