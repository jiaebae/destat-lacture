import { useRef, useState, type SubmitEvent } from "react";
import { isAddress } from "viem";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useWriteContract,
} from "wagmi";
import { appChain, rpcUrl } from "~/lib/chain";
import { SURVEY_ABI } from "../constant";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import SurveyChat from "../components/survey-chat";
import SurveyResults from "../components/survey-results";
import { Input } from "~/components/ui/input";
import type { Route } from "./+types/survey";

export default function Survey({ params }: Route.ComponentProps) {
  const validAddress = isAddress(params.surveyId);
  const address = validAddress ? (params.surveyId as `0x${string}`) : undefined;
  const query = { enabled: validAddress };
  const { address: account, chainId, isConnected } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const publicClient = usePublicClient({ chainId: appChain.id });
  const submitting = useRef(false);
  const [submission, setSubmission] = useState<{
    surveyId: string;
    account: string | undefined;
    status: "signing" | "confirming" | "success" | "error";
    message: string;
  } | null>(null);
  const currentSubmission =
    submission?.surveyId === params.surveyId && submission.account === account
      ? submission
      : null;
  const busy =
    submission?.status === "signing" || submission?.status === "confirming";

  const questionsQuery = useReadContract({
    address,
    abi: SURVEY_ABI,
    functionName: "getQuestions",
    chainId: appChain.id,
    query,
  });
  const titleQuery = useReadContract({
    address,
    abi: SURVEY_ABI,
    functionName: "title",
    chainId: appChain.id,
    query,
  });
  const descriptionQuery = useReadContract({
    address,
    abi: SURVEY_ABI,
    functionName: "description",
    chainId: appChain.id,
    query,
  });

  const answersQuery = useReadContract({
    address,
    abi: SURVEY_ABI,
    functionName: "getAnswers",
    chainId: appChain.id,
    query: { enabled: validAddress, refetchInterval: 5000 },
  });
  const targetQuery = useReadContract({
    address,
    abi: SURVEY_ABI,
    functionName: "targetNumber",
    chainId: appChain.id,
    query,
  });
  const isAnswered = Boolean(
    account &&
    answersQuery.data?.some(
      (answer) => answer.respondent.toLowerCase() === account.toLowerCase(),
    ),
  );
  const showResults = isAnswered || currentSubmission?.status === "success";

  if (!validAddress) return <p role="alert">올바른 설문 주소가 아닙니다.</p>;
  if (
    questionsQuery.error ||
    titleQuery.error ||
    descriptionQuery.error ||
    targetQuery.error
  ) {
    return (
      <p role="alert">
        설문을 불러오지 못했습니다. Hardhat 노드와 계약 주소를 확인해 주세요.
      </p>
    );
  }
  if (
    questionsQuery.isPending ||
    titleQuery.isPending ||
    descriptionQuery.isPending ||
    targetQuery.isPending
  ) {
    return <p role="status">설문을 불러오는 중입니다...</p>;
  }
  const questions = questionsQuery.data ?? [];

  const submitAnswer = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || showResults) return;
    if (answersQuery.isPending || answersQuery.error) return;
    const fail = (message: string) =>
      setSubmission({
        surveyId: params.surveyId,
        account,
        status: "error",
        message,
      });
    if (!address || !account || !isConnected) {
      fail("먼저 지갑을 연결해 주세요.");
      return;
    }
    if (chainId !== appChain.id) {
      fail("MetaMask의 네트워크를 설정된 네트워크로 변경해 주세요.");
      return;
    }
    if (!publicClient || questions.length === 0) return;

    const formData = new FormData(event.currentTarget);
    const answers = questions.map((_, i) => {
      const value = formData.get(i.toString());
      return typeof value === "string" && value !== "" ? Number(value) : NaN;
    });
    if (
      answers.some(
        (value, i) =>
          !Number.isInteger(value) ||
          value < 0 ||
          value > 255 ||
          value >= questions[i].options.length,
      )
    ) {
      fail("모든 질문에서 유효한 선택지를 선택해 주세요.");
      return;
    }

    submitting.current = true;
    setSubmission({
      surveyId: params.surveyId,
      account,
      status: "signing",
      message: "MetaMask에서 제출을 승인해 주세요.",
    });
    try {
      const hash = await writeContractAsync({
        address,
        abi: SURVEY_ABI,
        functionName: "submitAnswer",
        args: [{ respondent: account, answers }],
        account,
        chainId: appChain.id,
      });
      setSubmission({
        surveyId: params.surveyId,
        account,
        status: "confirming",
        message: "블록체인에서 제출을 확인하는 중입니다...",
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success")
        throw new Error("트랜잭션이 실패했습니다.");
      setSubmission({
        surveyId: params.surveyId,
        account,
        status: "success",
        message: "답변이 블록체인에 저장되었습니다.",
      });
      void answersQuery.refetch();
    } catch (error) {
      console.error("답변 제출 실패:", error);
      fail(
        "제출이 취소되었거나 실패했습니다. 지갑 잔액과 설문 마감 여부를 확인해 주세요.",
      );
    } finally {
      submitting.current = false;
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-3 [--primary:#65a30d] lg:h-[calc(100dvh-8rem)] lg:min-h-[620px] lg:grid-cols-[minmax(260px,1fr)_minmax(0,2fr)]">
      <SurveyChat key={params.surveyId} />
      <Card className="order-first min-w-0 gap-8 rounded-xl shadow-sm [--card-spacing:--spacing(6)] lg:order-last">
        <CardHeader>
          <CardTitle className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titleQuery.data}</CardTitle>
          <CardDescription>{descriptionQuery.data}</CardDescription>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-y-auto pb-6">
          {showResults ? (
            <div className="space-y-4">
              <p role="status">이 지갑은 이미 설문에 참여했습니다.</p>
              <Button
                type="button"
                variant="outline"
                disabled={answersQuery.isFetching}
                onClick={() => void answersQuery.refetch()}
              >
                {answersQuery.isFetching ? "갱신 중..." : "결과 새로고침"}
              </Button>
              {answersQuery.error && (
                <p role="alert">
                  최신 응답을 불러오지 못했습니다. 다시 시도해 주세요.
                </p>
              )}
              {answersQuery.isPending ? (
                <p role="status">결과를 불러오는 중입니다...</p>
              ) : (
                <SurveyResults
                  questions={questions}
                  responses={answersQuery.data ?? []}
                  target={targetQuery.data ?? 0n}
                />
              )}
            </div>
          ) : (
            <form
              key={`${params.surveyId}:${account ?? "disconnected"}`}
              onSubmit={submitAnswer}
              className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2"
            >
              {answersQuery.isPending && (
                <p role="status">참여 여부를 확인하는 중입니다...</p>
              )}
              {answersQuery.error && (
                <div role="alert" className="sm:col-span-2">
                  참여 여부를 확인하지 못했습니다.
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void answersQuery.refetch()}
                  >
                    다시 시도
                  </Button>
                </div>
              )}
              {questions.length === 0 && <p>등록된 질문이 없습니다.</p>}
              {questions.map((q, i) => (
                <div className="flex flex-col" key={i}>
                  <span className="mb-2 text-sm">{q.question}</span>
                  {q.options.map((o, j) => (
                    <label className="flex items-center gap-1" key={j}>
                      <Input
                        type="radio"
                        required
                        name={i.toString()}
                        value={j.toString()}
                        className="peer sr-only"
                        disabled={
                          busy || currentSubmission?.status === "success"
                        }
                      ></Input>
                      <span className="size-4 shrink-0 rounded-full border-2 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"></span>
                      <span className="font-semibold">{o}</span>
                    </label>
                  ))}
                </div>
              ))}
              <Button
                type="submit"
                className="w-full rounded-lg bg-primary text-white hover:bg-primary/90"
                disabled={
                  answersQuery.isPending ||
                  !!answersQuery.error ||
                  questions.length === 0 ||
                  busy ||
                  currentSubmission?.status === "success"
                }
              >
                {busy
                  ? "제출 중..."
                  : currentSubmission?.status === "success"
                    ? "제출 완료"
                    : "Submit"}
              </Button>
              {currentSubmission && (
                <p
                  className="sm:col-span-2"
                  role={
                    currentSubmission.status === "error" ? "alert" : "status"
                  }
                >
                  {currentSubmission.message}
                </p>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
