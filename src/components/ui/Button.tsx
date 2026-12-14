import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
  size?: "sm" | "md";
};

const variants = {
  primary: "primary",
  secondary: "quiet",
  quiet: "quiet",
  danger: "primary danger",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`btn ${variants[variant]} ${size === "sm" ? "small" : ""} ${className}`}
      {...props}
    />
  );
}
