import { api } from "./apiClient";

export async function sendChatMessage(message, sessionId) {
  if (!message?.trim()) {
    throw { detail: "Enter a question before sending." };
  }

  const data = await api("/api/chat", {
    method: "POST",
    json: {
      message: message.trim(),
      question: message.trim(),
      prompt: message.trim(),
      ...(sessionId ? { session_id: sessionId } : {}),
    },
  });

  return {
    reply:
      data?.reply ??
      data?.answer ??
      data?.response ??
      data?.message ??
      data?.content ??
      (typeof data === "string" ? data : JSON.stringify(data)),
    raw: data,
  };
}
