import { EyeIcon, UsersIcon } from "lucide-react";
import { Link } from "react-router";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";

export default function SurveyCard({
  title,
  description,
  view,
  count,
  image,
  address,
}: {
  title: string;
  description: string;
  view: number;
  count: number;
  image: string;
  address: string;
}) {
  return (
    <Link to={`/survey/${address}`}>
      <Card className="max-w-96">
        <CardHeader>
          <div className="flex flex-row justify-between items-center">
            <CardTitle>{title}</CardTitle>
            <div className="flex flex-row gap-2">
              <div className="flex flex-row text-xs gap-0.5">
                <EyeIcon size={17} /> {view}
              </div>
              <div className="flex flex-row text-xs gap-0.5">
                <UsersIcon size={17} /> {count}
              </div>
            </div>
          </div>

          <CardDescription className="line-clamp-2 min-h-10">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {image ? <img className="aspect-[4/3] w-full rounded-2xl object-contain" src={image} alt={title} />
            : <div className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">등록된 이미지 없음</div>}
        </CardContent>
        <CardFooter>
          <span className="flex h-9 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground">
            Join
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
