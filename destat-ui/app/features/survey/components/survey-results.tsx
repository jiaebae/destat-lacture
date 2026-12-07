interface Question {
  question: string;
  options: readonly string[];
}

interface Answer {
  answers: readonly number[];
}

export function summarizeResults(
  questions: readonly Question[],
  responses: readonly Answer[],
) {
  return questions.map((question, questionIndex) => {
    const counts = question.options.map(() => 0);
    for (const response of responses) {
      const selected = response.answers[questionIndex];
      if (
        Number.isInteger(selected) &&
        selected >= 0 &&
        selected < counts.length
      ) {
        counts[selected] += 1;
      }
    }
    const total = counts.reduce((sum, count) => sum + count, 0);
    return { ...question, counts, total };
  });
}

export function targetPercentage(count: number, target: bigint) {
  return target > 0n ? Number((BigInt(count) * 10000n) / target) / 100 : 0;
}

export default function SurveyResults({
  questions,
  responses,
  target,
}: {
  questions: readonly Question[];
  responses: readonly Answer[];
  target: bigint;
}) {
  const results = summarizeResults(questions, responses);

  return (
    <section aria-label="설문 결과">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Survey Progress</h2>
        <span className="text-sm text-muted-foreground">
          응답 {responses.length} / 목표 {target.toString()}명
        </span>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        막대 비율은 목표 참여 인원을 기준으로 계산합니다.
      </p>
      {responses.length === 0 && (
        <p className="mb-4 text-sm text-muted-foreground">
          아직 제출된 응답이 없습니다.
        </p>
      )}
      {questions.length === 0 && <p>등록된 질문이 없습니다.</p>}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {results.map((question, i) => (
          <div key={i}>
            <h3 className="mb-2 font-bold">{question.question}</h3>
            <div className="space-y-2">
              {question.options.map((option, j) => {
                const count = question.counts[j];
                const percent = targetPercentage(count, target);
                return (
                  <div
                    key={j}
                    className="relative overflow-hidden rounded-2xl bg-muted"
                  >
                    <div
                      role="meter"
                      aria-label={`${question.question}: ${option}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(percent, 100)}
                      aria-valuetext={`${count}표, ${percent.toFixed(1)}%`}
                      className="absolute inset-y-0 left-0 bg-blue-400/40 transition-[width] duration-300"
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                    <div className="relative flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 break-words font-medium">
                        {option}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {count}표 · {percent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
