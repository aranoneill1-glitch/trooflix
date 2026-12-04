import { Suspense } from "react";
import WatchLivePageInner from "./WatchLivePage.client";

export const instant = false;

export default function WatchLivePage(props: any) {
  return (<Suspense fallback={null}><WatchLivePageInner {...props} /></Suspense>);
}
