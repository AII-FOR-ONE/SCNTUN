import { identity } from "../../server";
import { can } from "../../model";
import { generateQuiz } from "../../quiz-generator";

export async function POST(req: Request) {
  const actor = await identity();
  if (!actor || !can(actor.role, "sheet"))
    return new Response(null, { status: 403 });
  const { R2_ACCOUNT_ID, WORKERS_AI_TOKEN } = process.env;
  if (!R2_ACCOUNT_ID || !WORKERS_AI_TOKEN)
    return new Response(null, { status: 503 });
  return generateQuiz(req, async (model, input) => {
    const res = await fetch(
      "https://api.cloudflare.com/client/v4/accounts/" +
        R2_ACCOUNT_ID +
        "/ai/run/" +
        model,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + WORKERS_AI_TOKEN,
        },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(75000),
      },
    );
    return (await res.json()).result;
  }).catch(() => new Response(null, { status: 502 }));
}
