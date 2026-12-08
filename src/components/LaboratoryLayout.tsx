import type { ComponentProps } from "react";

export default function LaboratoryLayout({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`rune-creator practice-page laboratory-layout ${className}`} />;
}
