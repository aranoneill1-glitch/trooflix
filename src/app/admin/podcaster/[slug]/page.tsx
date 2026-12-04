import { Suspense } from "react";
import PodcasterVideosPageInner from "./PodcasterVideosPage.client";

export const instant = false;

export default function PodcasterVideosPage(props: any) {
  return (<Suspense fallback={null}><PodcasterVideosPageInner {...props} /></Suspense>);
}
