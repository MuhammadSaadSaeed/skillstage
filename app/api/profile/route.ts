import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/src/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'university', 'degree', 'targetField', 'jobField', 'targetCompany', 'difficulty', 'language'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    const profile = await storage.saveStudentProfile({
      name: body.name,
      university: body.university,
      degree: body.degree,
      targetField: body.targetField,
      jobField: body.jobField,
      targetCompany: body.targetCompany,
      difficulty: body.difficulty,
      language: body.language,
      cvContent: body.cvContent,
      cvSkills: body.cvSkills,
      cvProjectSummary: body.cvProjectSummary
    });
    
    return NextResponse.json({
      success: true,
      profile,
      message: 'Profile saved successfully'
    });
    
  } catch (error) {
    console.error('Error saving profile:', error);
    return NextResponse.json(
      { error: 'Failed to save profile' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const studentId = request.nextUrl.searchParams.get('studentId');
    
    if (!studentId) {
      return NextResponse.json(
        { error: 'Missing studentId parameter' },
        { status: 400 }
      );
    }
    
    const profile = await storage.getStudentProfile(studentId);
    
    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      profile
    });
    
  } catch (error) {
    console.error('Error fetching profile:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}