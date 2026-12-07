import { saveSurvey } from "../save-survey.server";

// Resource route: fetch receives JSON, not an HTML document from the page route.
export async function action({ request }: { request: Request }) {
  if (request.method !== "POST") {
    return Response.json({ error: "POST 요청만 허용됩니다." }, { status: 405 });
  }
  return saveSurvey(request);
}

export function loader() {
  return Response.json({ error: "POST 요청만 허용됩니다." }, { status: 405 });
}
