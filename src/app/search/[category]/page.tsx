import { Suspense } from "react";
import CategoryPageInner from "./CategoryPage.client";

export const instant = false;

export default function CategoryPage(props: any) {
  return (<Suspense fallback={null}><CategoryPageInner {...props} /></Suspense>);
}
