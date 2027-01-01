// Validation for POST /api/chat request bodies.
//
// The client must never be able to inject its own `system` (or `tool`)
// messages: the server builds the system prompt itself. Message count and
// size are also capped so a single request cannot send an unbounded
// conversation to the paid upstream API.

export const ALLOWED_MODES = ['chat', 'generate', 'debug', 'explain', 'optimize'];
export const MAX_MESSAGES = 50;
export const MAX_MESSAGE_CHARS = 20000;
export const MAX_TOTAL_CHARS = 60000;

function fail(status, error) {
  return { ok: false, status, error };
}

export function validateChatRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return fail(400, 'Request body must be a JSON object.');
  }

  const { messages, mode = 'chat' } = body;

  if (!ALLOWED_MODES.includes(mode)) {
    return fail(400, `Invalid mode. Expected one of: ${ALLOWED_MODES.join(', ')}.`);
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return fail(400, 'messages must be a non-empty array.');
  }
  if (messages.length > MAX_MESSAGES) {
    return fail(413, `Too many messages: at most ${MAX_MESSAGES} are allowed.`);
  }

  let totalChars = 0;
  let hasUserMessage = false;
  const cleanMessages = [];

  for (const message of messages) {
    if (!message || typeof message !== 'object' || Array.isArray(message)) {
      return fail(400, 'Each message must be an object with role and content.');
    }
    if (message.role !== 'user' && message.role !== 'assistant') {
      return fail(400, 'Message role must be "user" or "assistant".');
    }
    if (typeof message.content !== 'string' || message.content.trim() === '') {
      return fail(400, 'Message content must be a non-empty string.');
    }
    if (message.content.length > MAX_MESSAGE_CHARS) {
      return fail(413, `A message exceeds ${MAX_MESSAGE_CHARS} characters.`);
    }
    totalChars += message.content.length;
    if (totalChars > MAX_TOTAL_CHARS) {
      return fail(413, `Conversation exceeds ${MAX_TOTAL_CHARS} characters in total.`);
    }
    if (message.role === 'user') hasUserMessage = true;
    // Forward only role/content; drop any extra client-supplied fields.
    cleanMessages.push({ role: message.role, content: message.content });
  }

  if (!hasUserMessage) {
    return fail(400, 'At least one user message is required.');
  }

  return { ok: true, messages: cleanMessages, mode };
}
