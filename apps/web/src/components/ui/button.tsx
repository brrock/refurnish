import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "~/lib/utils";

const buttonVariants = cva(
  "[--control-icon-color:currentColor] [&_svg]:-mx-0.5 relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[var(--control-radius)] border font-medium text-body outline-none transition-[color,background-color,border-color,box-shadow] duration-(--duration-hover) before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--control-radius)-1px)] pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-64 aria-disabled:cursor-not-allowed aria-disabled:opacity-64 [&_svg:not([class*='text-'])]:text-[var(--control-icon-color)] [&_svg:not([class*='size-'])]:size-4.5 sm:[&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: {
        compact:
          "h-(--control-height) gap-1.5 rounded-md px-[calc(--spacing(2)-1px)] before:rounded-[calc(var(--radius-md)-1px)] [&_svg:not([class*='size-'])]:size-3.5",
        default: "h-(--control-height) px-[calc(--spacing(2.5)-1px)]",
        icon: "size-9 sm:size-8",
        "icon-lg": "size-10 sm:size-9",
        "icon-micro":
          "size-5 rounded-sm p-0 before:rounded-[calc(var(--radius-sm)-1px)] [&_svg:not([class*='size-'])]:size-3",
        "icon-tiny": "size-4 p-0 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 sm:size-7",
        "icon-sm-pill": "size-8 rounded-full before:rounded-full sm:size-7",
        "icon-xl":
          "size-11 sm:size-10 [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4.5",
        "icon-xs":
          "size-7 sm:size-6 not-in-data-[slot=input-group]:[&_svg:not([class*='size-'])]:size-4 sm:not-in-data-[slot=input-group]:[&_svg:not([class*='size-'])]:size-3.5",
        "icon-xs-pill":
          "size-6 rounded-full before:rounded-full sm:size-5 [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-8 px-[calc(--spacing(3)-1px)]",
        micro:
          "h-5 gap-1.5 rounded-sm px-[calc(--spacing(1.5)-1px)] text-meta before:rounded-[calc(var(--radius-sm)-1px)] [&_svg:not([class*='size-'])]:size-3 sm:[&_svg:not([class*='size-'])]:size-3",
        multiline:
          "min-h-(--control-height) px-[calc(--spacing(2.5)-1px)] py-[calc(--spacing(1)-1px)] whitespace-normal",
        sm: "h-(--control-height) gap-1.5 px-[calc(--spacing(2.5)-1px)]",
        "sm-touch": "h-11 gap-1.5 px-[calc(--spacing(2.5)-1px)] sm:h-7",
        "sm-pill": "h-(--control-height) gap-1.5 rounded-full px-2.5",
        "sm-multiline":
          "min-h-(--control-height) gap-1.5 px-[calc(--spacing(2.5)-1px)] py-[calc(--spacing(1)-1px)] whitespace-normal",
        /* Touch height at every width, for controls that sit on a full-screen surface. */
        touch:
          "h-11 gap-1.5 px-[calc(--spacing(3)-1px)] text-[13px] sm:px-[calc(--spacing(4)-1px)] sm:text-sm",
        xl: "h-9 px-[calc(--spacing(3.5)-1px)] text-title [&_svg:not([class*='size-'])]:size-4.5",
        xs: "h-6 gap-1.5 px-[calc(--spacing(2)-1px)] [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-3.5",
        "xs-multiline":
          "min-h-6 gap-1.5 px-[calc(--spacing(2)-1px)] py-[calc(--spacing(1)-1px)] whitespace-normal [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-3.5",
        "xs-pill":
          "h-5 gap-1 rounded-full px-[calc(--spacing(2)-1px)] text-meta before:rounded-full [&_svg:not([class*='size-'])]:size-4 sm:[&_svg:not([class*='size-'])]:size-3.5",
      },
      variant: {
        default:
          "[--control-icon-color:currentColor] border-transparent bg-action text-action-foreground [:hover,[data-pressed]]:bg-action/88",
        destructive:
          "border-transparent bg-destructive text-white [:hover,[data-pressed]]:bg-destructive/88",
        "destructive-outline":
          "border-transparent bg-fill-hover text-destructive-foreground hover:bg-destructive/10 [:active,[data-pressed]]:bg-destructive/16",
        ghost:
          "[--control-icon-color:var(--contrast-muted-foreground)] border-transparent text-foreground hover:bg-fill-hover [:active,[data-pressed]]:bg-fill-active",
        "ghost-muted":
          "[--control-icon-color:currentColor] border-transparent text-muted-foreground hover:bg-fill-hover [:active,[data-pressed]]:bg-fill-active [:hover,[data-pressed]]:text-foreground",
        "ghost-destructive":
          "[--control-icon-color:currentColor] border-transparent text-muted-foreground hover:bg-fill-hover [:active,[data-pressed]]:bg-fill-active [:hover,[data-pressed]]:text-destructive",
        "ghost-warning":
          "[--control-icon-color:currentColor] border-transparent text-warning-foreground/64 [:hover,[data-pressed]]:bg-warning/24 [:hover,[data-pressed]]:text-warning-foreground",
        glass:
          "surface-glass [--control-icon-color:var(--contrast-muted-foreground)] rounded-full border-border/60 text-foreground shadow-sm before:rounded-full [:hover,[data-pressed]]:border-border",
        link: "border-transparent underline-offset-4 [:hover,[data-pressed]]:underline",
        "media-close":
          "[--control-icon-color:currentColor] border-transparent bg-black/65 text-white shadow-sm ring-1 ring-white/20 [:hover,[data-pressed]]:bg-black/80 focus-visible:ring-white",
        "media-navigation":
          "[--control-icon-color:currentColor] absolute top-1/2 z-20 -translate-y-1/2 border-transparent text-white/90 [:hover,[data-pressed]]:bg-white/10 [:hover,[data-pressed]]:text-white focus-visible:ring-white focus-visible:ring-offset-transparent",
        outline:
          "[--control-icon-color:var(--contrast-muted-foreground)] border-transparent bg-fill-hover text-foreground [:hover,:active,[data-pressed]]:bg-fill-active",
        overlay: "border-transparent bg-black/70 text-white/65 [:hover,[data-pressed]]:bg-black/90",
        secondary:
          "border-transparent bg-fill-hover text-foreground [:hover,:active,[data-pressed]]:bg-fill-active",
        "warning-outline":
          "border-transparent bg-warning-surface text-warning-foreground [:hover,[data-pressed]]:border-transparent [:hover,[data-pressed]]:bg-warning/16 dark:[:hover,[data-pressed]]:bg-warning/24",
      },
    },
  },
);

type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

interface ButtonProps extends useRender.ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

function Button({ className, variant, size, render, ...props }: ButtonProps) {
  const typeValue: React.ButtonHTMLAttributes<HTMLButtonElement>["type"] = render
    ? undefined
    : "button";

  const defaultProps = {
    className: cn(buttonVariants({ className, size, variant })),
    "data-slot": "button",
    type: typeValue,
  };

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}

export { Button, buttonVariants, type ButtonSize, type ButtonVariant };

const inlineButtonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center gap-0.5 font-medium underline-offset-2 [text-align:var(--inline-button-text-align,center)] [white-space:var(--inline-button-white-space,nowrap)] hover:underline focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-64",
  {
    defaultVariants: { tone: "default" },
    variants: {
      touchTarget: {
        padded: "pointer-coarse:min-h-11 pointer-coarse:px-1.5",
      },
      tone: {
        default: "text-foreground",
        muted: "text-muted-foreground hover:text-foreground",
        destructive: "text-destructive/80 hover:text-destructive",
        picker:
          "gap-1 text-foreground decoration-from-font underline-offset-4 data-popup-open:underline",
      },
    },
  },
);

export function InlineButton({
  className,
  tone,
  touchTarget,
  render,
  ...props
}: useRender.ComponentProps<"button"> & VariantProps<typeof inlineButtonVariants>) {
  const defaultProps = {
    className: cn(inlineButtonVariants({ tone, touchTarget }), className),
    "data-slot": "inline-button",
    type: render ? undefined : ("button" as const),
  };
  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(defaultProps, props),
    render,
  });
}
