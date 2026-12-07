import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/create-survey";
import { saveSurvey } from "../save-survey.server";
import { getServerSupabase } from "~/postgres/supabase.server";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, uploadMessage } from "../upload-proof";
import { appChain, rpcUrl } from "~/lib/chain";

export const action = ({ request }: Route.ActionArgs) => saveSurvey(request);
export const loader = async () => {
  try {
    const { data, error } = await getServerSupabase().storage.getBucket("images");
    return { storageReady: !error && !!data?.public };
  } catch { return { storageReady: false }; }
};
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { useRef, useState, type SubmitEvent } from "react";
import { useAccount, usePublicClient, useSignMessage, useWriteContract } from "wagmi";
import { SURVEY_FACTORY, SURVEY_FACTORY_ABI } from "../constant";
import { decodeEventLog, parseEther, type Hash } from "viem";

export default function CreateSurvey({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [options, setOptions] = useState([1]);
  const [image, setImage] = useState("");
  const { writeContractAsync } = useWriteContract();
  const { signMessageAsync } = useSignMessage();
  const { address: account, chainId } = useAccount();
  const client = usePublicClient({ chainId: appChain.id });
  const lock = useRef(false);
  const uploadSignature = useRef<{ txHash: Hash; signature: Hash } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState<{ txHash: Hash; file: File; owner: `0x${string}`; id: string } | null>(null);

  const saveOffchain = async (item: NonNullable<typeof pending>) => {
    if (account?.toLowerCase() !== item.owner.toLowerCase()) throw new Error("설문을 생성한 지갑으로 연결해 주세요.");
    if (uploadSignature.current?.txHash !== item.txHash) {
      setMessage("이미지 저장을 위한 지갑 서명을 확인해 주세요. 가스비는 들지 않습니다.");
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await item.file.arrayBuffer()));
      const imageHash = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
      const signature = await signMessageAsync({ account: item.owner, message: uploadMessage(item.txHash, imageHash, SURVEY_FACTORY) });
      uploadSignature.current = { txHash: item.txHash, signature };
    }
    const body = new FormData();
    body.append("txHash", item.txHash);
    body.append("signature", uploadSignature.current.signature);
    body.append("image", item.file);
    setMessage("이미지와 설문 정보를 저장하는 중입니다...");
    const response = await fetch("/survey/save", { method: "POST", body, headers: { Accept: "application/json" } });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("저장 서버 응답을 받지 못했습니다. 계약을 다시 생성하지 말고 아래 저장 재시도 버튼을 눌러 주세요.");
    }
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "설문 정보 저장에 실패했습니다.");
    if (typeof result.id !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(result.id)) throw new Error("저장된 설문 주소를 확인하지 못했습니다. 저장을 재시도해 주세요.");
    setSaved(true);
    setMessage("저장이 완료되었습니다. 설문 화면으로 이동합니다...");
    void navigate(`/survey/${result.id}`, { replace: true });
  };

  const retrySave = async () => {
    if (!pending || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try { await saveOffchain(pending); }
    catch (error) { setError(error instanceof Error ? error.message : "저장에 실패했습니다."); }
    finally { lock.current = false; setBusy(false); }
  };

  const uploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      setImage(reader.result as string);
    };

    reader.readAsDataURL(file);
  };

  const addQuestion = () => {
    setOptions([...options, 1]);
  };

  const deleteQuestion = () => {
    if (options.length <= 1) return;
    setOptions(options.slice(0, options.length - 1));
  };

  const addOption = (i: number) => {
    setOptions(options.map((o, j) => (i == j ? o + 1 : o)));
  };

  const deleteOption = (i: number) => {
    if (options[i] <= 1) return;
    setOptions(options.map((o, j) => (i == j ? o - 1 : o)));
  };

  interface Question {
    question: string;
    options: string[];
  }

  const createSurvey = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!loaderData.storageReady) { setError("이미지 저장소에 연결하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요."); return; }
    if (lock.current || pending) return;
    setError("");
    if (!account || !client) { setError("먼저 지갑을 연결해 주세요."); return; }
    if (chainId !== appChain.id) { setError("Kairos 테스트넷으로 변경해 주세요."); return; }
    const form = new FormData(e.currentTarget);
    const file = form.get("image");
    if (!(file instanceof File) || !file.size || file.size > MAX_IMAGE_BYTES || !IMAGE_TYPES.includes(file.type)) {
      setError("PNG/JPEG/WebP 이미지를 선택해 주세요. 최대 5MB입니다."); return;
    }
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const target = String(form.get("target") ?? "");
    const pool = String(form.get("pool") ?? "");
    const questions: Question[] = form.getAll("q").map((q, i) => ({
      question: String(q).trim(), options: form.getAll(String(i)).map(o => String(o).trim()),
    }));
    if (!title || !description || !/^[1-9]\d*$/.test(target) || !/^\d+(\.\d{1,18})?$/.test(pool)
      || !questions.length || questions.some(q => !q.question || !q.options.length || q.options.length > 256 || q.options.some(o => !o))) {
      setError("제목·설명·질문·선택지와 목표 인원 및 보상 금액을 확인해 주세요."); return;
    }
    lock.current = true; setBusy(true);
    try {
      const value = parseEther(pool);
      const [minimumPool, minimumReward] = await Promise.all([
        client.readContract({ address: SURVEY_FACTORY, abi: SURVEY_FACTORY_ABI, functionName: "min_pool_amount" }),
        client.readContract({ address: SURVEY_FACTORY, abi: SURVEY_FACTORY_ABI, functionName: "min_reward_amount" }),
      ]);
      if (value < minimumPool || value / BigInt(target) < minimumReward) throw new Error("보상 풀이 계약의 최소 풀 금액 또는 1인당 최소 보상보다 작습니다.");
      setMessage("MetaMask에서 설문 생성을 승인해 주세요.");
      const txHash = await writeContractAsync({
        address: SURVEY_FACTORY, abi: SURVEY_FACTORY_ABI, functionName: "createSurvey",
        args: [{ title, description, targetNumber: BigInt(target), questions }], value, account, chainId: appChain.id,
      });
      // Preserve the hash immediately so a receipt timeout cannot cause another deployment.
      const item = { txHash, file, owner: account, id: "" };
      setPending(item);
      setMessage("블록체인에서 설문 생성을 확인하는 중입니다...");
      const receipt = await client.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== "success") { setPending(null); throw new Error("설문 생성 트랜잭션이 실패했습니다."); }
      for (const log of receipt.logs) {
        if (log.address.toLowerCase() !== SURVEY_FACTORY.toLowerCase()) continue;
        try {
          const event = decodeEventLog({ abi: SURVEY_FACTORY_ABI, eventName: "SurveyCreated", data: log.data, topics: log.topics });
          item.id = event.args[0]; break;
        } catch { /* Ignore unrelated events. */ }
      }
      setPending({ ...item });
      await saveOffchain(item);
    } catch (error) {
      setError(error instanceof Error ? error.message : "생성 또는 저장에 실패했습니다.");
    } finally { lock.current = false; setBusy(false); }
  };

  return (
    <div className="flex justify-center w-full">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>Create Survey</CardTitle>
          <CardDescription>
            Build and publish a new survey to collect reliable responses
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={createSurvey} encType="multipart/form-data">
            <fieldset disabled={busy || !!pending} className="min-w-0">
            <label className="flex flex-col mb-4">
              <h1 className="font-bold">Title</h1>
              <Input type="text" name="title" />
            </label>
            <label className="flex flex-col mb-4">
              <h1 className="font-bold mb-2">Description</h1>
              <Input type="text" name="description" />
            </label>
            <label className="flex flex-col mb-4">
              <h1 className="font-bold mb-2">Target Number</h1>
              <Input type="text" name="target" />
            </label>
            <label className="flex flex-col mb-4">
              <h1 className="font-bold mb-2">Reward Pool Size</h1>
              <Input type="text" name="pool" placeholder={`ex) 10 (${appChain.nativeCurrency.symbol})`} />
            </label>
            <h1 className="font-bold">Questions</h1>
            {options.map((n, i) => (
              <div className="mb-4" key={i}>
                <Input type="text" placeholder="Question" name="q" />
                <div>
                  {Array.from({ length: n }).map((_, j) => (
                    <div className="flex items-center" key={j}>
                      {j == n - 1 && j != 0 ? (
                        <Button
                          type="button"
                          onClick={() => deleteOption(i)}
                          className="h-8 w-8 rounded-full mr-1 bg-red-200"
                        >
                          -
                        </Button>
                      ) : (
                        <div className="h-8 w-8 rounded-full mr-1.5"></div>
                      )}
                      <Input
                        type="text"
                        placeholder="Option"
                        name={i.toString()}
                      />
                      {j == n - 1 && (
                        <Button
                          type="button"
                          disabled={n >= 256}
                          onClick={() => addOption(i)}
                          className="h-8 w-8 rounded-full ml-1 bg-gray-300"
                        >
                          +
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex justify-center items-center mb-4">
              <Button
                type="button"
                onClick={() => deleteQuestion()}
                className="h-8 w-8 rounded-full mr-1 bg-red-200"
              >
                -
              </Button>
              <Button
                type="button"
                onClick={() => addQuestion()}
                className="h-8 w-8 rounded-full mr-1 bg-gray-300"
              >
                +
              </Button>
            </div>

            <h1 className="font-bold mb-2">Upload File</h1>
            <Card>
              <CardContent>
                <div className="flex justify-center items-center relative">
                  {image ? (
                    <div className="flex justify-center items-center w-[300px] h-[300px] border-2 rounded-2">
                      <img
                        src={image}
                        className="rounded-2xl object-cover w-[300px] h-[300px]"
                      />
                    </div>
                  ) : (
                    <div className="flex justify-center items-center w-[300px] h-[300px] border-2 rounded-2xl">
                      +
                    </div>
                  )}

                  <label className="absolute w-[300px] h-[300px] top-0">
                    <Input
                      type="file"
                      name="image"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={uploadFile}
                    />
                  </label>
                </div>
              </CardContent>
            </Card>
            {!loaderData.storageReady && <p role="alert" className="mt-4 text-sm text-red-600">이미지 저장소에 연결하지 못했습니다. 페이지를 새로고침해 주세요.</p>}
            <Button type="submit" disabled={!loaderData.storageReady} className="w-full mt-4">
              {busy ? "Creating..." : saved ? "Created" : "Create"}
            </Button>
          </fieldset>
          </form>
          {message && <p role="status" className="mt-4">{message}</p>}
          {error && <p role="alert" className="mt-4 break-words text-red-600">{error}</p>}
          {pending && !saved && <Button type="button" disabled={busy} onClick={retrySave} className="mt-4 w-full">이미지·정보 저장 재시도 (계약 재생성 없음)</Button>}
          {saved && <Link to="/survey/all" className="mt-4 block underline">설문 목록으로 이동</Link>}
        </CardContent>
      </Card>
    </div>
  );
}
