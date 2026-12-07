import { useAccount, useDisconnect } from "wagmi";
import { Button } from "./ui/button";

export default function WalletButton({ onConnect }: { onConnect: () => void }) {
  const { address, isConnected } = useAccount();
  const { disconnect, isPending, error } = useDisconnect();

  return (
    <div className="justify-self-end">
      <Button
        disabled={isPending}
        title={address ?? "Connect wallet"}
        onClick={() => {
          if (isConnected) disconnect();
          else onConnect();
        }}
      >
        {isConnected ? "Disconnect" : "Connect"}
      </Button>
      {error && (
        <p role="alert" className="absolute right-4 top-full max-w-80 rounded-md border bg-background p-3 text-sm">
          연결 해제에 실패했습니다. 다시 시도해 주세요.
        </p>
      )}
    </div>
  );
}
