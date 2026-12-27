import { buildCsvExport } from '@server/modules/csvExport/index.ts';

const BAD_REQUEST = 400;

export const POST = async (request: Request): Promise<Response> => {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'The request body is not valid JSON.' }, { status: BAD_REQUEST });
  }
  const result = buildCsvExport(body);
  if (!result.ok) {
    return Response.json({ error: result.message }, { status: BAD_REQUEST });
  }
  return new Response(result.csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${result.fileName}"`,
    },
  });
};
