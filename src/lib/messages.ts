import type { Message, Role, State } from "./store";

/** A queued message is visible only to its sender until the employee is verified. */
export const isVisibleMessage = (message: Message, role: Role) =>
  message.deliveryStatus !== "pending_verification" || message.role === role;

/** A sender and an undelivered message never contribute incoming unread state. */
export const isUnreadReceived = (message: Message, role: Role) =>
  message.deliveryStatus !== "pending_verification" &&
  message.role !== role &&
  !message.readBy.includes(role);

export const unreadReceivedCount = (messages: Message[], role: Role) =>
  messages.filter((message) => isUnreadReceived(message, role)).length;

export const messagesInThread = (messages: Message[], threadId: string, legacyThreadId: string) =>
  messages.filter((message) => (message.threadId ?? legacyThreadId) === threadId);

/** Only the current recipient's delivered incoming messages may change read state. */
export function setThreadReceivedRead(
  messages: Message[],
  role: Role,
  threadId: string,
  legacyThreadId: string,
  read: boolean,
  displayed?: ReadonlySet<string>,
) {
  for (const message of messagesInThread(messages, threadId, legacyThreadId)) {
    if (
      (displayed && !displayed.has(message.id)) ||
      message.role === role ||
      message.deliveryStatus === "pending_verification"
    )
      continue;
    if (read && !message.readBy.includes(role)) message.readBy.push(role);
    if (!read) message.readBy = message.readBy.filter((reader) => reader !== role);
  }
}

type ConversationState = Pick<State, "messages" | "employeeId" | "conversationUnread">;

export function isConversationUnread(state: ConversationState, role: Role, threadId: string) {
  if (role === "employee" && threadId !== state.employeeId) return false;
  return (
    state.conversationUnread?.[role]?.includes(threadId) === true ||
    messagesInThread(state.messages, threadId, state.employeeId).some((message) =>
      isUnreadReceived(message, role),
    )
  );
}

/** Manual conversation state also works before any message has been received. */
export function markConversationRead(
  state: ConversationState,
  role: Role,
  threadId: string,
  read: boolean,
  displayed?: ReadonlySet<string>,
) {
  if (role === "employee" && threadId !== state.employeeId) return;
  state.conversationUnread ??= {};
  const marked = state.conversationUnread[role] ?? [];
  state.conversationUnread[role] = read
    ? marked.filter((id) => id !== threadId)
    : Array.from(new Set([...marked, threadId]));
  setThreadReceivedRead(state.messages, role, threadId, state.employeeId, read, displayed);
}

/** Verification in My Team releases the held messages, preserving their original sender/time. */
export function releaseVerifiedMessages(state: Pick<State, "messages" | "employeeId" | "team">) {
  const verified = new Set(
    state.team
      .filter((member) => member.verified === true && member.active !== false)
      .map((m) => m.id),
  );
  for (const message of state.messages) {
    if (
      message.deliveryStatus === "pending_verification" &&
      verified.has(message.threadId ?? state.employeeId)
    ) {
      delete message.deliveryStatus;
    }
  }
}

/** Search is tolerant of case, accents, extra whitespace and multi-word names. */
export const normalizeMessageSearch = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .trim();

export function matchesMessageSearch(query: string, ...values: (string | undefined)[]) {
  const terms = normalizeMessageSearch(query).split(/\s+/).filter(Boolean);
  const text = normalizeMessageSearch(values.filter(Boolean).join(" "));
  return terms.every((term) => text.includes(term));
}

export function workspaceUnreadCount(
  state: Pick<State, "messages" | "employeeId" | "team" | "conversationUnread">,
  role: Role,
) {
  const unread = state.messages.filter((message) => {
    const member = message.threadId ?? state.employeeId;
    return (
      (role === "contractor" || member === state.employeeId) &&
      state.team.some((person) => person.id === member) &&
      isUnreadReceived(message, role)
    );
  });
  const threads = new Set(unread.map((message) => message.threadId ?? state.employeeId));
  const manual = new Set(state.conversationUnread?.[role] ?? []);
  return (
    unread.length +
    [...manual].filter(
      (id) =>
        !threads.has(id) &&
        (role === "contractor" || id === state.employeeId) &&
        state.team.some((person) => person.id === id),
    ).length
  );
}
