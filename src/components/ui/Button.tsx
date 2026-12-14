import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "quiet" | "danger"; size?: "sm" | "md" };

const variants = {
  primary: "bg-clay text-white hover:bg-rust",
  secondary: "border border-[var(--line)] bg-white text-ink hover:bg-[#f5f2ec]",
  quiet: "bg-transparent text-ink-2 hover:bg-[#f5f2ec]",
  danger: "bg-alarm text-white hover:brightness-90",
};

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`inline-flex min-h-10 items-center justify-center gap-2 px-4 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${size === "sm" ? "min-h-8 px-3 text-sm" : ""} ${variants[variant]} ${className}`} {...props} />;
}
