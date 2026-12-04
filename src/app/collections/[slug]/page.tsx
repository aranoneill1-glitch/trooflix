import { Suspense } from "react";
import CollectionPageInner from "./CollectionPage.client";

export const instant = false;

export default function CollectionPage(props: any) {
  return (<Suspense fallback={null}><CollectionPageInner {...props} /></Suspense>);
}
