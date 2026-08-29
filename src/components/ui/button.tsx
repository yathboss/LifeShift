import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-2 border-line px-5 text-sm font-black tracking-[-0.02em] shadow-[4px_4px_0_#172033] transition duration-200 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45 active:translate-x-1 active:translate-y-1 active:shadow-none motion-reduce:transition-none motion-reduce:active:transform-none",
  {
    variants: {
      variant: {
        primary: "bg-accent text-text hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-accent-strong hover:shadow-[6px_6px_0_#172033]",
        secondary: "bg-white text-text hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-raised hover:shadow-[6px_6px_0_#172033]",
        ghost: "border-transparent bg-transparent text-text shadow-none hover:border-line hover:bg-surface-raised hover:shadow-[3px_3px_0_#172033]",
        danger: "bg-danger text-white hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-danger-soft hover:shadow-[6px_6px_0_#172033]",
      },
      size: {
        default: "min-h-11 px-5",
        lg: "min-h-13 px-7 text-base",
        sm: "min-h-9 px-4 text-xs",
        icon: "size-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button"
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
