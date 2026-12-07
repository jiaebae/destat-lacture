import { TrendingUpIcon, TrendingDownIcon, MinusIcon } from "lucide-react";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export default function TrendCard({
  title,
  value,
  trendValue,
  trendMessage,
  periodMessage,
}: {
  title: string;
  value: string;
  trendValue: string;
  trendMessage: string;
  periodMessage: string;
}) {
  const Icon = trendValue.startsWith("-") ? TrendingDownIcon : trendValue.startsWith("+") ? TrendingUpIcon : MinusIcon;
  return (
    <Card className="@container/card min-h-44 gap-4 rounded-xl bg-gradient-to-b from-white to-emerald-50/20 shadow-sm [--card-spacing:--spacing(6)]">
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
          {value}
        </CardTitle>
        <CardAction className="flex flex-col items-end gap-1 text-xs font-medium">
          <Icon className="size-5" />
          {trendValue || "—"}
        </CardAction>
      </CardHeader>
      <CardFooter className="mt-auto flex-col items-start gap-1.5 border-0 bg-transparent pt-0 text-sm">
        <div className="line-clamp-1 flex gap-2 font-medium">
          {trendMessage}
          {trendValue && <Icon className="size-4" />}
        </div>
        <div className="text-muted-foreground">{periodMessage}</div>
      </CardFooter>
    </Card>
  );
}
