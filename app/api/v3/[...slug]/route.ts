import { jsonError } from "@/lib/api-error-envelope";

export const runtime = "nodejs";

function missing() {
  return jsonError(404, "This API route does not exist", "not_found");
}

export function GET() {
  return missing();
}

export function POST() {
  return missing();
}

export function PATCH() {
  return missing();
}

export function PUT() {
  return missing();
}

export function DELETE() {
  return missing();
}
