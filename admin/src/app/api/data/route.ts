export async function GET() { return Response.json({ error: 'The legacy file data API has been retired. Use /api/backend/admin.' }, { status: 410 }); }
