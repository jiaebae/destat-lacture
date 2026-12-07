import { useEffect, useRef, useState } from "react";
import { SendIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "~/components/ui/card";
import MessageBubble from "./message-bubble";

export default function SurveyChat() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  return (
    <Card className="min-h-0 gap-5 rounded-xl shadow-sm [--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold">Live Chat</CardTitle>
        <span title="실시간 전송 없이 현재 화면에서만 표시됩니다." className="text-[10px] text-muted-foreground">Demo</span>
      </CardHeader>
      <CardContent role="log" aria-label="채팅 화면 미리보기" className="flex h-96 min-h-0 flex-col gap-6 overflow-y-auto lg:h-auto lg:flex-1">
        {Array.from({ length: 12 }, (_, i) => <MessageBubble key={i} sender={i % 2 === 0} />)}
        {messages.map((message, i) => <MessageBubble key={`sent-${i}`} sender nickname="You" message={message} />)}
        <div ref={bottom} />
      </CardContent>
      <CardFooter className="mt-auto border-0 bg-transparent pt-0">
        <form className="relative w-full" onSubmit={event => {
          event.preventDefault();
          const message = draft.trim();
          if (!message) return;
          setMessages(previous => [...previous, message]);
          setDraft("");
        }}>
          <input aria-label="채팅 메시지 미리보기" value={draft} onChange={event => setDraft(event.target.value)} maxLength={500}
            placeholder="type a message..." className="h-9 w-full rounded-full border bg-white pl-3 pr-10 text-xs outline-none focus:ring-2 focus:ring-primary/30" />
          <Button type="submit" aria-label="미리보기에 메시지 추가" disabled={!draft.trim()}
            className="absolute right-1.5 top-1.5 size-6 rounded-lg bg-primary p-1 text-white hover:bg-primary/90"><SendIcon className="size-4" /></Button>
        </form>
      </CardFooter>
    </Card>
  );
}
