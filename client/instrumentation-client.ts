import { startPage } from "./components/page-area";

export const onRouterTransitionStart = (url: string) => startPage(url);
