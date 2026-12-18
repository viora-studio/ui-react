"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { createPortal } from "react-dom";
import React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface ActionBarPositioning {
  /**
   * The gutter from the edge in pixels.
   *
   * @default '16px'
   */
  gutter?: string;
  /**
   * The placement of the action bar.
   *
   * @default "bottom"
   */
  placement?: "bottom" | "bottom-start" | "bottom-end";
}

interface ActionBarContextValue {
  /**
   * The open state of the action bar
   */
  isOpen?: boolean;
  /**
   * Whether to lazy mount the action bar
   */
  lazyMount?: boolean;
  /**
   * The function to call when the action bar is closed
   */
  onClose?: () => void;
  /**
   * The function to call when the action bar is opened
   */
  onOpen?: () => void;
  /**
   * The positioning of the action bar.
   */
  positioning: ActionBarPositioning;
  /**
   * The function to call when the action bar is mounted
   */
  unmountOnExit?: boolean;
}

const ActionBarContext = React.createContext<ActionBarContextValue | null>(
  null
);

export interface ActionBarProps
  extends Pick<ActionBarContextValue, "lazyMount" | "unmountOnExit"> {
  /**
   * Whether to close the action bar when the Escape key is pressed.
   *
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * The default open state of the action bar.
   */
  defaultOpen?: boolean;
  /**
   * The function to call when the open state of the action bar changes.
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * The open state of the action bar.
   */
  open?: boolean;
  /**
   * Placement and gutter of the action bar.
   */
  positioning?: ActionBarContextValue["positioning"];
}

const defaultPositioning = { gutter: "16px", placement: "bottom" } as const;

export const ActionBar = (props: React.PropsWithChildren<ActionBarProps>) => {
  const {
    open,
    defaultOpen = false,
    closeOnEscape = true,
    positioning,
    lazyMount = true,
    unmountOnExit = true,
    onOpenChange,
    ...rest
  } = props;

  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const handleClose = React.useCallback(() => {
    if (!isControlled) {
      setInternalOpen(false);
    }

    onOpenChange?.(false);
  }, [isControlled, onOpenChange]);

  const handleOpen = React.useCallback(() => {
    if (!isControlled) {
      setInternalOpen(true);
    }

    onOpenChange?.(true);
  }, [isControlled, onOpenChange]);

  React.useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!closeOnEscape) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      if (event.defaultPrevented) {
        return;
      }

      event.preventDefault();
      handleClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeOnEscape, handleClose, isOpen]);

  const context = React.useMemo(
    () => ({
      isOpen,
      lazyMount,
      onClose: handleClose,
      onOpen: handleOpen,
      positioning: { ...defaultPositioning, ...positioning },
      unmountOnExit,
    }),
    [handleClose, handleOpen, isOpen, lazyMount, unmountOnExit, positioning]
  );

  return <ActionBarContext.Provider value={context} {...rest} />;
};

export interface ActionBarTriggerProps
  extends useRender.ComponentProps<"button"> {}

export const ActionBarTrigger = (props: ActionBarTriggerProps) => {
  const { onClick, render, ...rest } = props;

  const { onOpen, isOpen } = _useActionBar();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onOpen?.();
    onClick?.(event);
  };

  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">({
      "aria-expanded": isOpen,
      ...{ "data-slot": "action-bar-trigger", "data-state": isOpen ? "open" : "closed" },
      onClick: handleClick,
      type: "button",
    }, rest),
  });
};

const actionBarPositionerVariants = cva(
  [
    "fixed inset-x-0 bottom-0 z-50",
    "flex",
    "px-4 pb-[calc(var(--gutter)+env(safe-area-inset-bottom,0))]",
    "pointer-events-none",
    "data-[state=closed]:animate-out data-[state=open]:animate-in",
    "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
    "data-[state=closed]:[animation-fill-mode:forwards]",
    "data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:slide-out-to-bottom-2",
    "motion-reduce:animate-none!",
  ],
  {
  defaultVariants: {
    placement: "bottom",
  },
  variants: {
    /**
     * Where it sits at the bottom of the screen: `bottom`, `bottom-start` or
     * `bottom-end`.
     */
    placement: {
      bottom: "justify-center",
      "bottom-end": "justify-end",
      "bottom-start": "justify-start",
    },
  },
});

export interface ActionBarContentProps
  extends useRender.ComponentProps<"div"> {}

// The controls a toolbar's arrow keys move between.
const TOOLBAR_ITEMS =
  "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";

export const ActionBarContent = (props: ActionBarContentProps) => {
  const {
    "aria-labelledby": ariaLabelledby,
    className,
    onKeyDown,
    render,
    ...rest
  } = props;

  const { isOpen, lazyMount, unmountOnExit, positioning } = _useActionBar();

  const { placement, gutter } = positioning;
  const positionerRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(!lazyMount || !!isOpen);
  const [exited, setExited] = React.useState(!isOpen);
  const [portalReady, setPortalReady] = React.useState(false);

  React.useEffect(() => setPortalReady(true), []);
  React.useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setExited(false);
      return;
    }
    if (!mounted || exited) return;

    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const animations = positionerRef.current?.getAnimations() ?? [];
      Promise.all(animations.map((animation) => animation.finished.catch(() => {}))).then(() => {
        if (!cancelled) {
          setExited(true);
          if (unmountOnExit) setMounted(false);
        }
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [isOpen, mounted, exited, unmountOnExit]);

  // A toolbar's arrow keys: Left and Right move to the previous and the next
  // control, in reading order and around the ends, Home and End to the first
  // and the last. Tab still stops on each control.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const target = event.target as HTMLElement;
    // A field keeps its own arrow keys.
    if (target.closest("input, select, textarea, [contenteditable]")) {
      return;
    }
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(TOOLBAR_ITEMS)
    );
    const index = items.indexOf(target);
    if (index === -1) {
      return;
    }
    const forward =
      getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
    let next: number;
    switch (event.key) {
      case "ArrowRight":
        next = index + forward;
        break;
      case "ArrowLeft":
        next = index - forward;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    items[(next + items.length) % items.length]?.focus();
  };

  const content = useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">({
      "aria-labelledby": ariaLabelledby,
      className: cn(
        "[--space:--spacing(2)]",
        "flex w-fit items-center gap-1",
        "rounded-xl border shadow-lg/5",
        "px-[calc(var(--space)+2px)] py-(--space)",
        "bg-popover text-popover-foreground pointer-events-auto",
        className
      ),
      ...{ "data-slot": "action-bar-content" },
      onKeyDown: handleKeyDown,
      role: "toolbar",
    }, rest),
  });

  if (!portalReady || (!mounted && !isOpen)) return null;

  return createPortal(
    <div
      ref={positionerRef}
      className={cn(actionBarPositionerVariants({ placement }))}
      data-placement={placement}
      data-slot="action-bar-positioner"
      data-state={isOpen ? "open" : "closed"}
      hidden={!isOpen && exited}
      style={{ "--gutter": gutter, display: !isOpen && exited ? "none" : undefined } as React.CSSProperties}
    >
      {content}
    </div>,
    document.body
  );
};

export interface ActionBarSeparatorProps
  extends React.ComponentProps<typeof Separator> {}

export const ActionBarSeparator = (props: ActionBarSeparatorProps) => {
  const { className, ...rest } = props;

  return (
    <Separator
      className={cn("mx-1 h-1/2", className)}
      data-slot="action-bar-separator"
      orientation="vertical"
      {...rest}
    />
  );
};

export interface ActionBarCloseProps
  extends useRender.ComponentProps<"button"> {}

export const ActionBarClose = (props: ActionBarCloseProps) => {
  const { className, onClick, render, ...rest } = props;

  const { onClose, isOpen } = _useActionBar();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClose?.();
    onClick?.(event);
  };

  return useRender({
    defaultTagName: "button",
    render,
    props: mergeProps<"button">({
      "aria-label": "Close",
      className: cn(
        "opacity-64 transition-opacity",
        "hover:opacity-100",
        "motion-reduce:transition-none!",
        className
      ),
      ...{ "data-slot": "action-bar-close", "data-state": isOpen ? "open" : "closed" },
      onClick: handleClick,
      type: "button",
    }, rest),
  });
};

export interface ActionBarValueProps
  extends React.ComponentProps<typeof Badge> {
  /**
   * The number of items selected
   */
  count: number;
  /**
   * The label of the selection trigger
   */
  label?: string;
}

export const ActionBarValue = (props: ActionBarValueProps) => {
  const { label, count = 0, className, children, ...rest } = props;

  return (
    <Badge
      className={cn("shrink-0 font-medium text-sm tabular-nums", className)}
      data-slot="action-bar-value"
      // A polite live region: screen readers say the count as it changes.
      role="status"
      variant="secondary"
      {...rest}
    >
      {children ?? label ?? count}
    </Badge>
  );
};

export const ActionBarBody = (props: useRender.ComponentProps<"div">) => {
  const { className, render, ...rest } = props;

  return useRender({
    defaultTagName: "div",
    render,
    props: mergeProps<"div">({
      className: cn("flex items-center gap-1", "**:data-[slot=action-bar-separator]:h-2", className),
      ...{ "data-slot": "action-bar-body" },
    }, rest),
  });
};

const _useActionBar = () => {
  const context = React.useContext(ActionBarContext);

  if (!context) {
    throw new Error("Action bar parts must be used within an `ActionBar`.");
  }

  return context;
};
