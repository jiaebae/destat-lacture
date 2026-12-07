import { createHash } from "node:crypto";
import { createPublicClient, decodeEventLog, formatEther, http, verifyMessage, type Hash } from "viem";
import { appChain, rpcUrl } from "~/lib/chain";
import { getServerSupabase } from "~/postgres/supabase.server";
import { SURVEY_ABI, SURVEY_FACTORY, SURVEY_FACTORY_ABI } from "./constant";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, uploadMessage } from "./upload-proof";

export async function saveSurvey(request: Request) {
  try {
    if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin) {
      return Response.json({ error: "허용되지 않은 요청입니다." }, { status: 403 });
    }
    if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 100_000) {
      return Response.json({ error: "이미지는 5MB 이하로 선택해 주세요." }, { status: 413 });
    }
    const form = await request.formData();
    const file = form.get("image");
    const txHash = form.get("txHash");
    const signature = form.get("signature");
    if (!(file instanceof File) || !file.size || file.size > MAX_IMAGE_BYTES || !IMAGE_TYPES.includes(file.type)
      || typeof txHash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(txHash)
      || typeof signature !== "string" || !/^0x[0-9a-fA-F]{130}$/.test(signature)) {
      return Response.json({ error: "트랜잭션·서명·이미지 형식을 확인해 주세요. PNG/JPEG/WebP, 최대 5MB입니다." }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const digest = createHash("sha256").update(bytes).digest("hex");
    const client = createPublicClient({ chain: appChain, transport: http(process.env.CHAIN_RPC_URL || rpcUrl, { retryCount: 0, timeout: 10_000 }) });
    const receipt = await client.getTransactionReceipt({ hash: txHash as Hash });
    if (receipt.status !== "success" || receipt.to?.toLowerCase() !== SURVEY_FACTORY.toLowerCase()) {
      return Response.json({ error: "완료된 설문 생성 트랜잭션이 아닙니다." }, { status: 400 });
    }
    if (!await verifyMessage({ address: receipt.from, message: uploadMessage(txHash, digest, SURVEY_FACTORY), signature: signature as Hash })) {
      return Response.json({ error: "설문 생성자의 지갑 서명이 필요합니다." }, { status: 403 });
    }
    let address: `0x${string}` | undefined;
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== SURVEY_FACTORY.toLowerCase()) continue;
      try {
        const event = decodeEventLog({ abi: SURVEY_FACTORY_ABI, eventName: "SurveyCreated", data: log.data, topics: log.topics });
        address = event.args[0];
        break;
      } catch { /* Another factory event. */ }
    }
    if (!address) return Response.json({ error: "SurveyCreated 이벤트를 찾지 못했습니다." }, { status: 400 });
    const contract = { address, abi: SURVEY_ABI } as const;
    const [title, description, target, reward, questions] = await Promise.all([
      client.readContract({ ...contract, functionName: "title" }),
      client.readContract({ ...contract, functionName: "description" }),
      client.readContract({ ...contract, functionName: "targetNumber" }),
      client.readContract({ ...contract, functionName: "rewardAmount" }),
      client.readContract({ ...contract, functionName: "getQuestions" }),
    ]);
    const db = getServerSupabase();
    const id = address.toLowerCase();
    const { data: existing, error: lookupError } = await db.from("survey").select("tx_hash").eq("id", id).maybeSingle();
    if (lookupError) throw new Error("survey 테이블 조회 실패: 마이그레이션 및 서버 키를 확인해 주세요.");
    if (existing?.tx_hash.toLowerCase() === txHash.toLowerCase()) return Response.json({ success: true, id });
    if (existing) return Response.json({ error: "같은 주소에 다른 트랜잭션의 설문이 있습니다. 로컬 체인 초기화 전후 데이터를 확인해 주세요." }, { status: 409 });
    const path = `${appChain.id}/${id}/${digest}`;
    const { error: uploadError } = await db.storage.from("images").upload(path, bytes, { contentType: file.type, upsert: true });
    if (uploadError) throw new Error("이미지 업로드 실패: images 버킷과 서버 키를 확인해 주세요.");
    const { data: image } = db.storage.from("images").getPublicUrl(path);
    const { error: insertError } = await db.from("survey").upsert({
      id, chain_id: appChain.id, factory: SURVEY_FACTORY.toLowerCase(), tx_hash: txHash.toLowerCase(),
      title, description, target_number: target.toString(), reward_amount: formatEther(reward),
      questions: questions.map(q => ({ question: q.question, options: [...q.options] })),
      image: image.publicUrl, owner: receipt.from.toLowerCase(),
    }, { onConflict: "id", ignoreDuplicates: true });
    if (insertError) throw new Error("설문 저장 실패: survey 테이블 스키마를 확인해 주세요. 계약을 다시 생성하지 말고 저장을 재시도하세요.");
    return Response.json({ success: true, id });
  } catch (error) {
    // Do not return RPC URLs or credentials in upstream error details.
    const message = error instanceof Error && /^(서버의|survey 테이블|이미지 업로드 실패|설문 저장 실패)/.test(error.message)
      ? error.message : "저장하지 못했습니다. Hardhat 연결과 Supabase 서버 설정을 확인해 주세요.";
    return Response.json({ error: message }, { status: 500 });
  }
}
