import { Suspense } from "react";
import MessageThreadInner from "./MessageThread.client";

export const instant = false;

export default function MessageThread(props: any) {
  return (<Suspense fallback={null}><MessageThreadInner {...props} /></Suspense>);
}
