import { Suspense } from "react";
import OrderDetailInner from "./OrderDetail.client";

export const instant = false;

export default function OrderDetail(props: any) {
  return (<Suspense fallback={null}><OrderDetailInner {...props} /></Suspense>);
}
