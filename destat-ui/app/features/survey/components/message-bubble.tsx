import { User2Icon } from "lucide-react";

export default function MessageBubble({ sender, nickname = "Nickname", message = "this is a sample message" }: { sender: boolean; nickname?: string; message?: string }) {
  return (
    <div>
      {sender ? (
        <div className="flex flex-row items-center justify-end gap-1">
          <div className="flex flex-col justify-center items-end w-[70%]">
            <span className="font-semibold text-xs">{nickname}</span>
            <span className="max-w-full break-words text-xs bg-lime-200/70 px-2 py-0.5 rounded-3xl">
              {message}
            </span>
          </div>
          <User2Icon />
        </div>
      ) : (
        <div className="flex flex-row items-center gap-1">
          <User2Icon />
          <div className="flex flex-col justify-center w-[70%]">
            <span className="font-semibold text-xs">{nickname}</span>
            <span className="max-w-full break-words text-xs">{message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
