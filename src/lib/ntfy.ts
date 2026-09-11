import type { Department } from "./auth";

export const NTFY_BASE = "https://ntfy.sh";
export const FEEDBACK_TOPIC = "meganinho-feedback";

const NTFY_PUBLISH_URL = `${NTFY_BASE}/${FEEDBACK_TOPIC}`;

const FEEDBACK_EMOJI: Record<string, string> = {
  error: "\u274C",
  problem: "\u26A0\uFE0F",
  feature: "\uD83D\uDCA1",
};

const FEEDBACK_LABEL: Record<string, string> = {
  error: "Error",
  problem: "Problem",
  feature: "Feature request",
};

export function randomTopic(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return (
    "meganinho-chat-" +
    Array.from(bytes, (b) => chars[b % chars.length]).join("")
  );
}

export async function sendFeedback(input: {
  type: "error" | "problem" | "feature";
  message: string;
  sender: { name: string; email: string; department: Department };
  page: string;
}): Promise<void> {
  const { type, message, sender, page } = input;
  const body = [
    `From: ${sender.name} <${sender.email}>`,
    `Department: ${sender.department}`,
    `Page: ${page}`,
    "",
    message,
  ].join("\n");

  const res = await fetch(NTFY_PUBLISH_URL, {
    method: "POST",
    headers: {
      Title: `Meganinho feedback: ${FEEDBACK_LABEL[type] ?? type}`,
      Tags: FEEDBACK_EMOJI[type] ?? "meganinho",
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`Failed to send feedback (${res.status})`);
  }
}

export async function notifyChat(input: {
  topic: string;
  sender: { name: string; department: Department };
}): Promise<void> {
  const { topic, sender } = input;
  const res = await fetch(NTFY_PUBLISH_URL, {
    method: "POST",
    headers: {
      Title: "Meganinho support chat",
      Tags: "chat",
      Click: `${NTFY_BASE}/${topic}`,
    },
    body: `${sender.name} (${sender.department}) started a support chat — topic: ${topic}`,
  });

  if (!res.ok) {
    throw new Error(`Failed to notify (${res.status})`);
  }
}

export function subscribeChat(topic: string, since: string): EventSource {
  return new EventSource(
    `${NTFY_BASE}/${encodeURIComponent(topic)}/sse?since=${since}`,
  );
}

export async function sendMessage(input: {
  topic: string;
  sender: { name: string };
  message: string;
}): Promise<void> {
  const res = await fetch(`${NTFY_BASE}/${encodeURIComponent(input.topic)}`, {
    method: "POST",
    headers: { Title: input.sender.name },
    body: input.message,
  });

  if (!res.ok) {
    throw new Error(`Failed to send message (${res.status})`);
  }
}