import type { NextRequest } from 'next/server';
import { searchResources } from '@/features/content/resources.mjs';
import { errorResponse, json } from '@/lib/http';

export async function GET(request: NextRequest) {
  try {
    const parameters = request.nextUrl.searchParams;
    return json({ resources: await searchResources(parameters.get('source'), parameters.get('q')) });
  } catch (error) {
    return errorResponse(error);
  }
}
