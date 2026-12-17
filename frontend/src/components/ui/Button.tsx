import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { ArrowRightIcon } from "@heroicons/react/20/solid";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "ai" | "on-dark";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonShape = "control" | "pill";

type SharedStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  arrow?: boolean;
};

function buttonClassName(
  base: "button" | "icon-button",
  variant: ButtonVariant,
  size: ButtonSize | undefined,
  shape: ButtonShape,
  extra: string
): string {
  const parts = [base, `button-${variant}`];
  if (size) parts.push(`button-${size}`);
  if (shape === "pill") parts.push("button-pill");
  if (extra) parts.push(extra);
  return parts.join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  SharedStyleProps & {
    busy?: boolean;
    busyLabel?: string;
  };

export function Button({
  variant = "primary",
  size,
  shape = "control",
  busy = false,
  busyLabel,
  leadingIcon,
  trailingIcon,
  arrow = false,
  className = "",
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={buttonClassName("button", variant, size, shape, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy ? <span className="button-spinner" aria-hidden="true" /> : leadingIcon}
      <span className="button-content">{busy && busyLabel ? busyLabel : children}</span>
      {!busy && trailingIcon}
      {!busy && arrow && <ArrowRightIcon className="button-icon button-icon-arrow" aria-hidden="true" />}
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  SharedStyleProps & {
    className?: string;
  };

export function ButtonLink({
  variant = "primary",
  size,
  shape = "control",
  leadingIcon,
  trailingIcon,
  arrow = false,
  className = "",
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={buttonClassName("button", variant, size, shape, className)}>
      {leadingIcon}
      <span className="button-content">{children}</span>
      {trailingIcon}
      {arrow && <ArrowRightIcon className="button-icon button-icon-arrow" aria-hidden="true" />}
    </Link>
  );
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & {
  "aria-label": string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  busy?: boolean;
};

export function IconButton({
  variant = "ghost",
  size,
  shape = "control",
  busy = false,
  className = "",
  disabled,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={buttonClassName("icon-button", variant, size, shape, className)}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy ? <span className="button-spinner" aria-hidden="true" /> : children}
    </button>
  );
}
