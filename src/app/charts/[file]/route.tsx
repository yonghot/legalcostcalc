// The charts drew modeled figures. No page names them now; their old addresses answer 410.
const RETIRED = /^[a-z-]+-(?:matter-type|by-state|by-complexity)(?:-phone)?\.png$/;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return RETIRED.test(file) ? new Response("Gone", { status: 410 }) : new Response("Not found", { status: 404 });
}
