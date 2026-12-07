import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("features/home/pages/home.tsx"),
  route("dashboard", "features/dashboard/pages/dashboard.tsx"),
  route("dashboard/visit", "features/dashboard/pages/visit.ts"),
  route("survey/all", "features/survey/pages/all-survey.tsx"),
  route("survey/create", "features/survey/pages/create-survey.tsx"),
  route("survey/save", "features/survey/pages/save-survey.ts"),
  route("survey/:surveyId", "features/survey/pages/survey.tsx"),
  route("archive/finished", "features/archive/pages/finished-survey.tsx"),
  route("profile/survey", "features/profile/pages/survey.tsx"),
  route("profile/response", "features/profile/pages/my-response.tsx"),
] satisfies RouteConfig;
