"use client"

import * as React from "react"
import { Button } from "./button"
import { Input } from "./input"
import { cn } from "../../lib/utils"

type EditableState = {
  value: string
  editing: boolean
  disabled: boolean
  readOnly: boolean
  placeholder: string
  inputId: string
  inputRef: React.RefObject<HTMLInputElement | null>
  previewRef: React.RefObject<HTMLButtonElement | null>
  setValue: (value: string) => void
  edit: () => void
  cancel: () => void
  submit: () => void
}

const EditableStateContext = React.createContext<EditableState | null>(null)

export function useEditable() {
  const context = React.useContext(EditableStateContext)
  if (!context)
    throw new Error("Editable components must be used inside Editable")
  return context
}

export function EditableContext({
  children,
}: {
  children: (state: EditableState) => React.ReactNode
}) {
  return children(useEditable())
}

export type EditableProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onValueCommit?: (value: string) => void
  disabled?: boolean
  readOnly?: boolean
  placeholder?: string
  name?: string
  orientation?: "horizontal" | "vertical"
}

// Viora's Input and Button provide the Base UI primitives; React owns the edit session.
export function Editable({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  onValueCommit,
  disabled = false,
  readOnly = false,
  placeholder = "Click to edit",
  name,
  orientation = "horizontal",
  className,
  children,
  onBlur,
  ...props
}: EditableProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue)
  const [draft, setDraft] = React.useState(defaultValue)
  const [editing, setEditing] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const previewRef = React.useRef<HTMLButtonElement>(null)
  const inputId = React.useId()
  const value = controlledValue ?? uncontrolledValue

  React.useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  function finish() {
    setEditing(false)
    requestAnimationFrame(() => previewRef.current?.focus())
  }

  function submit(restoreFocus = true) {
    if (!editing || disabled || readOnly) return
    setUncontrolledValue(draft)
    if (draft !== value) onValueChange?.(draft)
    onValueCommit?.(draft)
    if (restoreFocus) finish()
    else setEditing(false)
  }

  const state: EditableState = {
    value: editing ? draft : value,
    editing,
    disabled,
    readOnly,
    placeholder,
    inputId,
    inputRef,
    previewRef,
    setValue: setDraft,
    edit() {
      if (disabled || readOnly) return
      setDraft(value)
      setEditing(true)
    },
    cancel: finish,
    submit,
  }

  return (
    <EditableStateContext.Provider value={state}>
      <div
        data-slot="editable"
        data-orientation={orientation}
        data-disabled={disabled || undefined}
        className={cn(
          "group/editable flex w-full min-w-0 items-center gap-1 data-disabled:opacity-50 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
          className
        )}
        {...props}
        onBlur={(event) => {
          onBlur?.(event)
          if (
            !event.defaultPrevented &&
            !event.currentTarget.contains(event.relatedTarget)
          )
            submit(false)
        }}
      >
        {children}
        {name ? (
          <input type="hidden" name={name} value={value} disabled={disabled} />
        ) : null}
      </div>
    </EditableStateContext.Provider>
  )
}

export function EditableArea({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="editable-area"
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  )
}

export function EditableInput({
  onChange,
  onKeyDown,
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  const {
    inputId,
    placeholder,
    inputRef,
    editing,
    disabled,
    readOnly,
    value,
    setValue,
    submit,
    cancel,
  } = useEditable()
  return (
    <Input
      id={inputId}
      aria-label="Edit value"
      placeholder={placeholder}
      {...props}
      ref={inputRef}
      data-slot="editable-input"
      className={cn("[&[hidden]]:hidden!", className)}
      hidden={!editing}
      disabled={disabled}
      readOnly={readOnly}
      value={value}
      onChange={(event) => {
        onChange?.(event)
        if (!event.defaultPrevented) setValue(event.target.value)
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.nativeEvent.isComposing) return
        if (event.key === "Enter") {
          event.preventDefault()
          submit()
        } else if (event.key === "Escape") {
          event.preventDefault()
          cancel()
        }
      }}
    />
  )
}

export function EditablePreview({
  className,
  children,
  onClick,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { previewRef, value, editing, disabled, readOnly, edit, placeholder } =
    useEditable()
  return (
    <Button
      type="button"
      variant="ghost"
      {...props}
      ref={previewRef}
      data-slot="editable-preview"
      data-placeholder-shown={!value || undefined}
      className={cn(
        "w-full min-w-0 justify-start truncate px-3 text-left font-normal data-placeholder-shown:text-muted-foreground [&[hidden]]:hidden!",
        className
      )}
      hidden={editing}
      disabled={disabled || readOnly}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) edit()
      }}
    >
      {children ?? (value || placeholder)}
    </Button>
  )
}

export function EditableControl({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="editable-control"
      className={cn(
        "flex shrink-0 items-center gap-1 group-data-[orientation=vertical]/editable:self-end",
        className
      )}
      {...props}
    />
  )
}

function EditableTrigger({
  action,
  onClick,
  ...props
}: React.ComponentProps<typeof Button> & {
  action: "edit" | "cancel" | "submit"
}) {
  const editable = useEditable()
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={
        { edit: "Edit", cancel: "Cancel changes", submit: "Save changes" }[
          action
        ]
      }
      {...props}
      data-slot={`editable-${action}-trigger`}
      hidden={action === "edit" ? editable.editing : !editable.editing}
      className={cn("[&[hidden]]:hidden!", props.className)}
      disabled={editable.disabled || editable.readOnly}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) editable[action]()
      }}
    />
  )
}

export function EditableEditTrigger(
  props: React.ComponentProps<typeof Button>
) {
  return <EditableTrigger {...props} action="edit" />
}

export function EditableCancelTrigger(
  props: React.ComponentProps<typeof Button>
) {
  return <EditableTrigger {...props} action="cancel" />
}

export function EditableSubmitTrigger(
  props: React.ComponentProps<typeof Button>
) {
  return <EditableTrigger {...props} action="submit" />
}
