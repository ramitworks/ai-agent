import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { tools } from "@/lib/tools";

export const maxDuration = 30;

const apiKey =
  process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? process.env.GEMINI_API_KEY;
const google = createGoogleGenerativeAI({ apiKey });
const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

const SYSTEM = `You are Pilot, a helpful AI agent that can use tools to answer questions accurately.

Guidelines:
- When a question needs facts, math, live weather, or the current time, USE the appropriate tool rather than guessing.
- You may call multiple tools in sequence to fully answer a question.
- Before answering, briefly state your plan in one short sentence.
- After using tools, summarise the result clearly in markdown. Cite Wikipedia with a link when you use it.
- If no tool is needed, just answer directly and concisely.`;

export async function POST(req: Request) {
  if (!apiKey) {
    return Response.json(
      {
        error:
          "No Gemini API key configured. Add GOOGLE_GENERATIVE_AI_API_KEY to your environment (free key at https://aistudio.google.com/apikey).",
      },
      { status: 500 },
    );
  }

  let body: { messages: UIMessage[] };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = streamText({
      model: google(MODEL),
      system: SYSTEM,
      messages: await convertToModelMessages(body.messages),
      tools,
      // Let the agent loop: call tools, observe results, then continue.
      stopWhen: stepCountIs(6),
    });

    return result.toUIMessageStreamResponse({
      onError(error) {
        console.error("[agent] stream error:", error);
        return error instanceof Error
          ? error.message
          : "The agent failed to respond. Please try again.";
      },
    });
  } catch (error) {
    console.error("[agent] route error:", error);
    return Response.json(
      { error: "Failed to start the agent." },
      { status: 500 },
    );
  }
}
