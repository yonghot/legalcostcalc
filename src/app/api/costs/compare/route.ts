import { NextResponse } from "next/server";
import { z } from "zod";
import { costPair } from "@/lib/services/cost-pair-service";
import { successResponse } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { withApiHandler, badRequest } from "@/lib/utils/api-handler";

const Query = z.object({
  category: z.string().refine((slug) => CATEGORIES.some((c) => c.slug === slug), "Invalid category"),
  states: z
    .string()
    .transform((list) => list.split(",").map((code) => code.trim().toUpperCase()))
    .refine((codes) => codes.length === 2, "Exactly 2 state codes are required (comma-separated)")
    .refine((codes) => codes.every((code) => STATES.some((s) => s.code === code)), "Invalid state code"),
});

/** One matter in the two states the visitor picked. */
export const GET = withApiHandler(async ({ request, rateLimitRemaining }) => {
  const query = Query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) {
    const { path, code, message } = query.error.issues[0]!;
    return badRequest(code === "custom" ? message : `The '${String(path[0])}' parameter is required`, rateLimitRemaining);
  }
  const { category, states } = query.data;
  return NextResponse.json(successResponse(states.map((state) => costPair(category, state))));
});
