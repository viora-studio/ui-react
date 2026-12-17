"use client"

import * as React from "react"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
} from "./combobox"
import { InputGroupButton } from "./input-group"
import { cn } from "../../lib/utils"
import { XIcon } from "lucide-react"

type TagsInputState = {
  value: string[]
  inputValue: string
  disabled: boolean
  readOnly: boolean
  placeholder: string
  inputId: string
  inputRef: React.RefObject<HTMLInputElement | null>
  setInputValue: (value: string) => void
  setValue: (value: string[]) => void
  add: (values: string[]) => void
}

const TagsInputStateContext = React.createContext<TagsInputState | null>(null)

export function useTagsInputContext() {
  const context = React.useContext(TagsInputStateContext)
  if (!context)
    throw new Error("TagsInput components must be used inside TagsInput")
  return context
}

export function TagsInputContext({
  children,
}: {
  children: (state: TagsInputState) => React.ReactNode
}) {
  return children(useTagsInputContext())
}

export type TagsInputProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  disabled?: boolean
  readOnly?: boolean
  name?: string
  placeholder?: string
  inputId?: string
  size?: "sm" | "md" | "lg"
  showClear?: boolean
}

// Viora's Combobox is backed by Base UI and supplies chip keyboard navigation.
export function TagsInput({
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  disabled = false,
  readOnly = false,
  name,
  placeholder = "Add a tag",
  inputId: providedInputId,
  size = "md",
  showClear = true,
  className,
  children,
  ...props
}: TagsInputProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const [inputValue, setInputValue] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement>(null)
  const generatedId = React.useId()
  const value = controlledValue ?? uncontrolledValue

  function setValue(next: string[]) {
    if (disabled || readOnly) return
    setUncontrolledValue(next)
    onValueChange?.(next)
  }

  const state: TagsInputState = {
    value,
    inputValue,
    disabled,
    readOnly,
    placeholder,
    inputId: providedInputId ?? generatedId,
    inputRef,
    setInputValue,
    setValue,
    add(values) {
      if (disabled || readOnly) return
      const next = [
        ...new Set([
          ...value,
          ...values.map((tag) => tag.trim()).filter(Boolean),
        ]),
      ]
      if (next.length !== value.length) setValue(next)
      setInputValue("")
    },
  }

  return (
    <TagsInputStateContext.Provider value={state}>
      <Combobox
        multiple
        value={value}
        onValueChange={setValue}
        inputValue={inputValue}
        onInputValueChange={setInputValue}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        open={false}
      >
        <div
          data-slot="tags-input"
          data-size={size}
          data-disabled={disabled || undefined}
          className={cn(
            "group/tags-input w-full data-disabled:opacity-50",
            className
          )}
          {...props}
        >
          <TagsInputControl>
            {children ??
              value.map((tag) => (
                <TagsInputItem key={tag} value={tag}>
                  {tag}
                </TagsInputItem>
              ))}
            <TagsInputInput />
            {showClear ? <TagsInputClearTrigger /> : null}
          </TagsInputControl>
        </div>
      </Combobox>
    </TagsInputStateContext.Provider>
  )
}

export function TagsInputControl({
  className,
  ...props
}: React.ComponentProps<typeof ComboboxChips>) {
  return (
    <ComboboxChips
      data-slot="tags-input-control"
      className={cn(
        "w-full min-w-0 group-data-[size=lg]/tags-input:min-h-11 group-data-[size=sm]/tags-input:min-h-8",
        className
      )}
      {...props}
    />
  )
}

export function TagsInputItem({
  value,
  showDelete = true,
  children,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxChip>, "showRemove"> & {
  value: string
  showDelete?: boolean
}) {
  const tags = useTagsInputContext()
  return (
    <ComboboxChip
      data-slot="tags-input-item"
      data-value={value}
      {...props}
      showRemove={false}
    >
      {children ?? value}
      {showDelete && !tags.readOnly ? (
        <InputGroupButton
          size="icon-xs"
          variant="ghost"
          tabIndex={-1}
          aria-label={`Remove ${value}`}
          disabled={tags.disabled}
          className="-mr-1 size-4 text-muted-foreground"
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.stopPropagation()
            tags.setValue(tags.value.filter((tag) => tag !== value))
            tags.inputRef.current?.focus()
          }}
        >
          <XIcon className="size-3" aria-hidden="true" />
        </InputGroupButton>
      ) : null}
    </ComboboxChip>
  )
}

export function TagsInputInput({
  onKeyDown,
  onPaste,
  ...props
}: React.ComponentProps<typeof ComboboxChipsInput>) {
  const { inputId, placeholder, inputRef, disabled, readOnly, add } =
    useTagsInputContext()
  return (
    <ComboboxChipsInput
      id={inputId}
      placeholder={placeholder}
      {...props}
      ref={inputRef}
      data-slot="tags-input-input"
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          disabled ||
          readOnly
        )
          return
        if (event.key === "Enter" || event.key === ",") {
          event.preventDefault()
          add([event.currentTarget.value])
        }
      }}
      onPaste={(event) => {
        onPaste?.(event)
        if (event.defaultPrevented || disabled || readOnly) return
        const text = event.clipboardData.getData("text")
        if (/[,\n\r]/.test(text)) {
          event.preventDefault()
          const input = event.currentTarget
          const combined =
            input.value.slice(0, input.selectionStart ?? input.value.length) +
            text +
            input.value.slice(input.selectionEnd ?? input.value.length)
          add(combined.split(/[,\n\r]+/))
        }
      }}
    />
  )
}

export function TagsInputClearTrigger({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof InputGroupButton>) {
  const tags = useTagsInputContext()
  if (!tags.value.length || tags.readOnly) return null
  return (
    <InputGroupButton
      type="button"
      size="icon-xs"
      variant="ghost"
      aria-label="Clear all tags"
      {...props}
      data-slot="tags-input-clear-trigger"
      className={cn("ml-auto shrink-0 text-muted-foreground", className)}
      disabled={tags.disabled}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        tags.setValue([])
        tags.setInputValue("")
        tags.inputRef.current?.focus()
      }}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </InputGroupButton>
  )
}
