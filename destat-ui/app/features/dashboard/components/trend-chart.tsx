"use client";

import { TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart";

interface ChartData {
  date: string;
  data: number | null;
}

const chartConfig = {
  data: {
    label: "Data",
    color: "#86efac",
  },
} satisfies ChartConfig;

export function TrendChart({
  title,
  description,
  trendMessage,
  periodMessage,
  chartData,
}: {
  title: string;
  description: string;
  trendMessage: string;
  periodMessage: string;
  chartData: ChartData[];
}) {
  return (
    <Card className="rounded-xl shadow-sm [--card-spacing:--spacing(6)]">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      <CardContent>
        <ChartContainer config={chartConfig} className="h-72 w-full aspect-auto">
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <CartesianGrid vertical={false} strokeOpacity={0.25} />

            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value.slice(5)}
            />

            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />

            <Area
              dataKey="data"
              type="monotone"
              fill="var(--color-data)"
              fillOpacity={0.45}
              stroke="var(--color-data)"
              dot={{ r: 3 }}
              connectNulls={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="border-0 bg-transparent pt-0">
        <div className="flex w-full items-start gap-2 text-sm">
          <div className="grid gap-2">
            <div className="flex items-center gap-2 leading-none font-medium">
              {trendMessage}
              {trendMessage && <TrendingUp className="h-4 w-4" />}
            </div>
            <div className="flex items-center gap-2 leading-none text-muted-foreground">
              {periodMessage}
            </div>
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}
