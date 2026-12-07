import { useEffect, useState } from "react";
import { createPublicClient, getContract, http } from "viem";
import { appChain, rpcUrl } from "~/lib/chain";

import { readSurveyImages } from "../images.server";
import type { Route } from "./+types/all-survey";

export async function loader() {
  try { return { images: await readSurveyImages(), imageError: false }; }
  catch { return { images: {} as Record<string, string>, imageError: true }; }
}
import SurveyCard from "../components/survey-card";
import { SURVEY_ABI, SURVEY_FACTORY, SURVEY_FACTORY_ABI } from "../constant";

interface SurveyMeta {
  title: string;
  description: string;
  count: number;
  view: number | null;
  image: string | null;
  address: string;
}

const onChainLoader = async (): Promise<SurveyMeta[]> => {
  const client = createPublicClient({
    chain: appChain,
    transport: http(rpcUrl),
  });

  const surveyFactoryContract = getContract({
    address: SURVEY_FACTORY,
    abi: SURVEY_FACTORY_ABI,
    client,
  });

  const surveys = await surveyFactoryContract.read.getSurveys();

  return Promise.all(
    surveys.map(async (surveyAddress) => {
      const surveyContract = getContract({
        address: surveyAddress,
        abi: SURVEY_ABI,
        client,
      });

      const [title, description, answers] = await Promise.all([
        surveyContract.read.title(),
        surveyContract.read.description(),
        surveyContract.read.getAnswers(),
      ]);

      return {
        title,
        description,
        count: answers.length,
        view: null,
        image: null,
        address: surveyAddress,
      };
    }),
  );
};

export default function AllSurvey({ loaderData }: Route.ComponentProps) {
  const [surveys, setSurveys] = useState<SurveyMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [metadataWarning, setMetadataWarning] = useState("");

  useEffect(() => {
    let active = true;

    const loadSurveys = async () => {
      try {
        const onchainSurveys = await onChainLoader();
        if (active) setSurveys(onchainSurveys);
        if (active) {
          setSurveys(onchainSurveys.map(survey => ({
            ...survey,
            image: loaderData.images[survey.address.toLowerCase()] ?? null,
          })));
          setMetadataWarning(loaderData.imageError ? "이미지를 불러오지 못했습니다. 페이지를 새로고침해 주세요." : "");
        }
      } catch (error) {
        if (active) {
          console.error("설문 조회 실패:", error);
          setError(
            "설문을 불러오지 못했습니다. Hardhat 노드와 계약 주소를 확인해 주세요.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadSurveys();

    return () => {
      active = false;
    };
  }, [loaderData.images, loaderData.imageError]);

  return (
    <div className="grid grid-cols-4 gap-4">
      <div className="flex flex-col justify-center items-center">
        <h1 className="text-2xl font-extrabold">Live Surveys</h1>
        <span className="font-light">Join the surveys!</span>
      </div>

      {metadataWarning && <p role="status" className="col-span-full text-sm text-muted-foreground">{metadataWarning}</p>}
      {loading && <p>설문을 불러오는 중입니다...</p>}

      {error && (
        <p role="alert" className="col-span-full text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && surveys.length === 0 && (
        <p>등록된 설문이 없습니다.</p>
      )}

      {surveys.map((survey) => (
        <SurveyCard
          key={survey.address}
          address={survey.address}
          title={survey.title}
          description={survey.description}
          view={survey.view ?? 0}
          count={survey.count}
          image={
            survey.image ?? ""
          }
        />
      ))}
    </div>
  );
}
