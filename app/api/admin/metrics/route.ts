import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/src/lib/storage';

export async function GET() {
  try {
    const metrics = await storage.getPlatformMetrics();
    
    return NextResponse.json({
      success: true,
      metrics
    });
    
  } catch (error) {
    console.error('Error fetching metrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch platform metrics' },
      { status: 500 }
    );
  }
}