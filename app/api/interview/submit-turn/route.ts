import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/src/lib/storage';
import { AIService } from '@/src/lib/ai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { sessionId, questionId, answer, isFollowUp = false } = body;
    
    if (!sessionId || !questionId || !answer) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Get session
    const session = await storage.getInterviewSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }
    
    // Check if this is a follow-up answer
    const followUpQuestion = session.followUpQuestions.find(fq => fq.questionId === questionId);
    
    // Evaluate the answer
    const evaluation = await AIService.evaluateAnswer(
      session.questions.find(q => q.id === questionId)?.text || 'Unknown question',
      answer,
      isFollowUp,
      session.answers.find(a => a.questionId === questionId)?.text
    );
    
    // Save the answer
    const updatedAnswers = [...session.answers, { questionId, text: answer, timestamp: new Date().toISOString() }];
    
    // Update follow-up question if answered
    const updatedFollowUpQuestions = [...session.followUpQuestions];
    if (followUpQuestion && !followUpQuestion.answered) {
      const index = updatedFollowUpQuestions.findIndex(fq => fq.questionId === questionId);
      if (index !== -1) {
        updatedFollowUpQuestions[index] = {
          ...updatedFollowUpQuestions[index],
          answered: true,
          answer
        };
      }
    }
    
    let updatedSession = { ...session };
    
    if (evaluation.status === 'needs_followup' && !isFollowUp && !followUpQuestion) {
      // Add follow-up question
      updatedFollowUpQuestions.push({
        questionId,
        followUpText: evaluation.followUpQuestion || 'Can you elaborate more on this?',
        reason: evaluation.reason || 'Incomplete answer',
        answered: false
      });
      
      updatedSession = {
        ...updatedSession,
        answers: updatedAnswers,
        followUpQuestions: updatedFollowUpQuestions
      };
      
      await storage.updateInterviewSession(sessionId, updatedSession);
      
      return NextResponse.json({
        success: true,
        status: 'needs_followup',
        followUpQuestion: evaluation.followUpQuestion,
        reason: evaluation.reason,
        session: updatedSession
      });
    } else {
      // Complete answer - update session with evaluation if this is final
      const allQuestions = session.questions.filter(q => !q.isFollowUp);
      const answeredQuestions = new Set([
        ...updatedAnswers.map(a => a.questionId),
        ...updatedFollowUpQuestions.filter(fq => fq.answered).map(fq => fq.questionId)
      ]);
      
      const allQuestionsAnswered = allQuestions.every(q => answeredQuestions.has(q.id));
      
      if (allQuestionsAnswered && evaluation.evaluation) {
        // Calculate overall score
        const dimensions = evaluation.evaluation.dimensions;
        const overallScore = Math.round(
          (dimensions.relevance + dimensions.keywordCoverage + dimensions.clarity + 
           dimensions.confidence + dimensions.completeness) / 5
        );
        
        // Generate verification code
        const verificationCode = `SKLSTG${Date.now().toString().slice(-6)}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
        
        const sessionEvaluation = {
          overallScore,
          dimensions: evaluation.evaluation.dimensions,
          feedback: evaluation.evaluation.feedback,
          idealAnswer: evaluation.evaluation.idealAnswer,
          verificationCode
        };
        
        updatedSession = {
          ...updatedSession,
          answers: updatedAnswers,
          followUpQuestions: updatedFollowUpQuestions,
          evaluation: sessionEvaluation,
          completedAt: new Date().toISOString()
        };
      } else {
        updatedSession = {
          ...updatedSession,
          answers: updatedAnswers,
          followUpQuestions: updatedFollowUpQuestions
        };
      }
      
      await storage.updateInterviewSession(sessionId, updatedSession);
      
      return NextResponse.json({
        success: true,
        status: 'complete',
        evaluation: evaluation.evaluation,
        session: updatedSession
      });
    }
    
  } catch (error) {
    console.error('Error submitting answer:', error);
    return NextResponse.json(
      { error: 'Failed to submit answer' },
      { status: 500 }
    );
  }
}