import type { NextRequest } from 'next/server';
import { act, roomState } from '@/features/rooms/store.mjs';
import { errorResponse, json } from '@/lib/http';
import { classroomJoinUrl, classroomOrigin } from '@/lib/classroom-address';

export async function GET(request: NextRequest, context: { params: Promise<{ pin: string }> }) {
  try {
    const { pin } = await context.params;
    const sessionId = request.cookies.get('spincraft_session')?.value || '';
    const state = roomState(pin, sessionId);
    const joinUrl = state.role === 'host' && state.phase !== 'ended' ? classroomJoinUrl(classroomOrigin(request), pin) : null;
    return json({ ...state, joinUrl });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest, context: { params: Promise<{ pin: string }> }) {
  try {
    const { pin } = await context.params;
    const sessionId = request.cookies.get('spincraft_session')?.value || '';
    const body = await request.json();
    return json(act(pin, sessionId, body.action, body));
  } catch (error) { return errorResponse(error); }
}
