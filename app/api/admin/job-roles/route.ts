import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/src/lib/storage';

export async function GET(request: NextRequest) {
  try {
    const activeOnly = request.nextUrl.searchParams.get('activeOnly') !== 'false';
    const roles = await storage.getJobRoles(activeOnly);
    
    return NextResponse.json({
      success: true,
      roles
    });
    
  } catch (error) {
    console.error('Error fetching job roles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch job roles' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { name, description, keySkills } = body;
    
    if (!name || !description || !keySkills) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    const role = await storage.createJobRole({
      name,
      description,
      keySkills: Array.isArray(keySkills) ? keySkills : [keySkills],
      isActive: true
    });
    
    return NextResponse.json({
      success: true,
      role,
      message: 'Job role created successfully'
    });
    
  } catch (error) {
    console.error('Error creating job role:', error);
    return NextResponse.json(
      { error: 'Failed to create job role' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    const { roleId, ...updates } = body;
    
    if (!roleId) {
      return NextResponse.json(
        { error: 'Missing roleId' },
        { status: 400 }
      );
    }
    
    const role = await storage.updateJobRole(roleId, updates);
    
    if (!role) {
      return NextResponse.json(
        { error: 'Job role not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      role,
      message: 'Job role updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating job role:', error);
    return NextResponse.json(
      { error: 'Failed to update job role' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const roleId = request.nextUrl.searchParams.get('roleId');
    
    if (!roleId) {
      return NextResponse.json(
        { error: 'Missing roleId parameter' },
        { status: 400 }
      );
    }
    
    const success = await storage.deleteJobRole(roleId);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Job role not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Job role deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting job role:', error);
    return NextResponse.json(
      { error: 'Failed to delete job role' },
      { status: 500 }
    );
  }
}