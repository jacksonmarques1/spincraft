import type { NextRequest } from 'next/server';
import { report } from '@/features/reports/report.mjs';
import { errorResponse, json } from '@/lib/http';

export async function GET(request: NextRequest, context: { params: Promise<{ pin: string }> }) {
  try {
    const { pin } = await context.params;
    return json(report(pin, request.cookies.get('spincraft_session')?.value || ''));
  } catch (error) { return errorResponse(error); }
}
