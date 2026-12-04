import { Suspense } from "react";
import PodcastVideoInner from "./PodcastVideo.client";

export const instant = false;

export default function PodcastVideo(props: any) {
  return (<Suspense fallback={null}><PodcastVideoInner {...props} /></Suspense>);
}
