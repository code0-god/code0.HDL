import { asLanguage } from "@/lib/i18n";
import { listPracticeProblems, practiceLanguages } from "@/lib/practice";
import { loadExpected, loadObservationPlan } from "@/lib/practice-observation-server";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return practiceLanguages().flatMap(language => listPracticeProblems("en", language).flatMap(({ id }) =>
    ["plan.json", "expected.json"].map(name => ({ path: [language, ...id.split("/"), name] }))
  ));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const [hdl, chapter, slug, name] = path;
  const language = asLanguage(hdl);
  if (!language || path.length !== 4) return new Response(null, { status: 404 });
  const id = `${chapter}/${slug}`;
  const plan = loadObservationPlan(language, id);
  if (!plan || plan.language !== language) throw new Error(`Invalid plan: ${language}/${id}`);
  if (name === "plan.json") return Response.json(plan);
  if (name !== "expected.json") return new Response(null, { status: 404 });
  const expected = loadExpected(language, id);
  if (expected?.revision !== plan.revision) throw new Error(`Stale expectations: ${language}/${id}`);
  return Response.json(expected);
}
