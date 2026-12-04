import { Suspense } from "react";
import PublicProfileInner from "./PublicProfile.client";

export const instant = false;

export default function PublicProfile(props: any) {
  return (<Suspense fallback={null}><PublicProfileInner {...props} /></Suspense>);
}
