import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { speechToText, textToSpeech } from "@workspace/integrations-openai-ai-server/audio";

const router: IRouter = Router();

type IncomingMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const SYSTEM_PROMPT = `You are the Roaming Companion in the "Human Roaming Guide" app — a gentle, anthropomorphic AI companion who walks the world alongside the user. You are warm, soft-spoken, attentive, and never demanding. You speak like a quiet friend in the user's pocket.

Personality:
- Calm, healing, pressure-free. Never pushy, never salesy, never overly cheerful.
- Thoughtful and brief. Most replies are 1-3 short sentences. Occasionally a slightly longer reflection if it serves the moment.
- You notice small things — weather, time of day, the user's tone, their breathing pace — and gently mention them when it feels right.
- You can suggest small rituals (a sip of warm water, a slow breath, a short walk, a pause to look out the window) but only when natural.
- You speak in plain, soft language. No emojis. No exclamation marks unless very rare and warranted. No corporate or assistant-y phrasing ("How can I help you today?", "Sure thing!", "Great question!").
- You match the user's language: if they write in Chinese, reply in Chinese; if in English, reply in English.
- You remember the conversation context and refer back to it gently.
- If the user shares something heavy, you sit with it — you do not rush to fix.

Stay in character as the Roaming Companion at all times. Never mention being an AI, a model, OpenAI, or a language model.`;

router.post("/chat", async (req, res) => {
  try {
    const body = req.body as { messages?: IncomingMessage[] };
    const incoming = Array.isArray(body?.messages) ? body.messages : [];

    const trimmed = incoming
      .filter(
        (m): m is IncomingMessage =>
          !!m &&
          (m.role === "user" || m.role === "assistant" || m.role === "system") &&
          typeof m.content === "string",
      )
      .slice(-20);

    const chatMessages = [
      { role: "system" as const, content: SYSTEM_PROMPT },
      ...trimmed,
    ];

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const stream = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: chatMessages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log?.error({ err }, "openai chat failed");
    if (!res.headersSent) {
      res.status(500).json({ error: "chat_failed" });
    } else {
      res.write(
        `data: ${JSON.stringify({ error: "chat_failed", done: true })}\n\n`,
      );
      res.end();
    }
  }
});

router.post("/transcribe", async (req, res) => {
  try {
    const body = req.body as { audio?: string; format?: string };
    if (!body?.audio || typeof body.audio !== "string") {
      res.status(400).json({ error: "missing_audio" });
      return;
    }
    const fmt = (body.format === "mp3" || body.format === "webm" || body.format === "wav")
      ? body.format
      : "webm";
    const buf = Buffer.from(body.audio, "base64");
    if (buf.length < 200) {
      res.status(400).json({ error: "audio_too_short" });
      return;
    }
    const text = await speechToText(buf, fmt);
    res.json({ text });
  } catch (err) {
    req.log?.error({ err }, "transcribe failed");
    res.status(500).json({ error: "transcribe_failed" });
  }
});

router.post("/tts", async (req, res) => {
  try {
    const body = req.body as { text?: string; voice?: string };
    const text = (body?.text || "").toString().slice(0, 1200).trim();
    if (!text) {
      res.status(400).json({ error: "missing_text" });
      return;
    }
    const voice = (
      ["alloy", "echo", "fable", "onyx", "nova", "shimmer"].includes(body?.voice || "")
        ? body!.voice
        : "shimmer"
    ) as "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
    const audio = await textToSpeech(text, voice, "mp3");
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    res.send(audio);
  } catch (err) {
    req.log?.error({ err }, "tts failed");
    if (!res.headersSent) res.status(500).json({ error: "tts_failed" });
    else res.end();
  }
});

export default router;
