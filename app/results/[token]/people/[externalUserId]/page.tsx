import { redirect } from "next/navigation";

/** Individual drill-down is retired. Old LMS links open the class view. */
export default async function PersonResultsPage({
  params,
}: {
  params: Promise<{ token: string; externalUserId: string }>;
}) {
  const { token } = await params;
  redirect(`/results/${encodeURIComponent(token)}`);
}
