import { answerEnquiry } from "@/lib/chat";
import { getPlants } from "@/lib/plants";

const MAX_LENGTH = 300;

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const message = (body as { message?: unknown } | null)?.message;

  if (typeof message !== "string" || !message.trim() || message.length > MAX_LENGTH) {
    return Response.json({ error: `Send a message of 1 to ${MAX_LENGTH} characters.` }, { status: 400 });
  }

  try {
    return Response.json(answerEnquiry(message, await getPlants()));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The catalog is unavailable right now." }, { status: 500 });
  }
}
