import { sample as s } from "@/lib/store";
import { localeFor, tr } from "@/lib/i18n";

export function DemoMessages({ reply }: { reply: boolean }) {
  const role = s.role;
  const filteredMessages = s.messages.slice(0, reply ? 2 : 1);
  return (
    <div className="space-y-2">
      {filteredMessages.map((message) => (
        <div
          id={`message-${message.id}`}
          key={message.id}
          className={`w-fit max-w-[85%] rounded-xl px-3 py-2 text-sm ${message.role === role ? "ml-auto bg-primary text-primary-foreground" : "bg-card text-card-foreground"}`}
        >
          <div className="text-xs font-semibold">{message.from}</div>
          {message.text && <div className="whitespace-pre-wrap break-words">{message.text}</div>}
          {message.photo && (
            <img
              className="mt-1 max-h-48 max-w-full rounded object-contain"
              src={message.photo}
              alt={tr(s.lang, "Message attachment")}
            />
          )}
          {message.deliveryStatus === "pending_verification" && (
            <p className="mt-1 text-xs font-semibold">
              {tr(s.lang, "Unsent · awaiting employee verification")}
            </p>
          )}
          <span className="block text-right text-[10px] opacity-75">
            {new Date(message.at).toLocaleString(localeFor(s.lang))}
          </span>
        </div>
      ))}
    </div>
  );
}
