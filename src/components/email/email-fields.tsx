/**
 * Subject and body of an email, with {{variables}} as chips. Used to write an
 * email to leads and to edit a saved template.
 */
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { Extension, type Editor } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Braces,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useEmailVariables } from "@/hooks/use-email";
import { cn } from "@/lib/utils";
import type { EmailVariable } from "@/types/email";
import {
  Variable,
  bodyToEditor,
  editorToBody,
  setVariableLabels,
  subjectToEditor,
} from "./variable-node";

export interface EmailValue {
  subject: string;
  body: string;
}

interface Props {
  /** The text to show; read again only when `resetKey` changes. */
  value: EmailValue;
  resetKey: number;
  /** `reset` is true right after the text was put in from outside (as the editor keeps it). */
  onChange: (value: EmailValue, reset: boolean) => void;
  /** The lead's own values, shown next to each variable. */
  values?: Record<string, string>;
  /** Variables of this email only; the lead variables when left out. */
  variables?: EmailVariable[];
  /** Only the body (the subject is not shown). */
  hideSubject?: boolean;
  placeholder?: string;
  /** Classes of the body box (its height). */
  bodyClassName?: string;
  className?: string;
}

const SubjectDocument = Document.extend({ content: "paragraph" });
const OneLine = Extension.create({
  name: "oneLine",
  addKeyboardShortcuts() {
    return { Enter: () => true, "Shift-Enter": () => true };
  },
});

const GROUPS = ["Lead", "Counselor", "Me", "Other"];

function VariableMenu({
  variables,
  values,
  onPick,
  children,
}: {
  variables: EmailVariable[];
  values?: Record<string, string>;
  onPick: (key: string) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const groups = [...GROUPS, ...new Set(variables.map((v) => v.group).filter((g) => !GROUPS.includes(g)))];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent portal={false} align="end" className="w-80 p-0">
        <Command>
          <CommandInput placeholder="Search variables" />
          <CommandList className="max-h-72">
            <CommandEmpty>No variable found</CommandEmpty>
            {groups.map((group) => {
              const items = variables.filter((v) => v.group === group);
              if (items.length === 0) return null;
              return (
                <CommandGroup key={group} heading={group}>
                  {items.map((v) => {
                    const value = values ? values[v.key] : v.sample;
                    return (
                      <CommandItem
                        key={v.key}
                        value={`${v.label} ${v.key}`}
                        onSelect={() => {
                          onPick(v.key);
                          setOpen(false);
                        }}
                      >
                        <span className="shrink-0">{v.label}</span>
                        <span
                          className={cn(
                            "ml-auto min-w-0 truncate text-xs",
                            value ? "text-muted-foreground" : "text-amber-600",
                          )}
                        >
                          {value || "Blank"}
                        </span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("size-8", active && "bg-muted text-foreground")}
    >
      {children}
    </Button>
  );
}

/** A typed address as a link: an email, a phone number or a web address. */
function linkHref(text: string) {
  const t = text.trim();
  if (!t) return "";
  if (/^(https?:|mailto:|tel:)/i.test(t)) return t;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  if (/^\+?[\d\s-]{7,}$/.test(t)) return `tel:${t.replace(/[\s-]/g, "")}`;
  return `https://${t}`;
}

function LinkButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const active = editor.isActive("link");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const href = linkHref(url);
    if (!href) return;
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !active) {
      chain.insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      chain.extendMarkRange("link").setLink({ href }).run();
    }
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setUrl((editor.getAttributes("link").href as string | undefined) ?? "");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          title="Link"
          aria-label="Link"
          aria-pressed={active}
          onMouseDown={(e) => e.preventDefault()}
          className={cn("size-8", active && "bg-muted text-foreground")}
        >
          <Link2 />
        </Button>
      </PopoverTrigger>
      <PopoverContent portal={false} className="w-80 p-3">
        <form onSubmit={apply} className="flex gap-2">
          <Input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            className="h-8"
          />
          <Button type="submit" size="sm" disabled={!url.trim()}>
            Add
          </Button>
          {active && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setOpen(false);
              }}
            >
              Remove
            </Button>
          )}
        </form>
      </PopoverContent>
    </Popover>
  );
}

function Fields({
  value,
  resetKey,
  onChange,
  values,
  variables,
  hideSubject,
  placeholder = "Write your email",
  bodyClassName,
  className,
}: Props & { variables: EmailVariable[] }) {
  const latest = useRef<EmailValue>(value);
  const changed = useRef(onChange);
  changed.current = onChange;

  function emit(next: Partial<EmailValue>, reset = false) {
    latest.current = { ...latest.current, ...next };
    changed.current(latest.current, reset);
  }

  const subject = useEditor({
    extensions: [
      SubjectDocument,
      Paragraph,
      Text,
      Variable,
      OneLine,
      Placeholder.configure({ placeholder: "Subject" }),
    ],
    content: subjectToEditor(value.subject),
    editorProps: {
      attributes: {
        class: "email-subject outline-none",
        "aria-label": "Subject",
        role: "textbox",
      },
    },
    onUpdate: ({ editor }) => emit({ subject: editor.getText() }),
  });

  const body = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Variable,
      Placeholder.configure({ placeholder }),
    ],
    content: bodyToEditor(value.body),
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { class: "email-body min-h-full outline-none", "aria-label": hideSubject ? placeholder : "Email" },
    },
    onUpdate: ({ editor }) => emit({ body: editorToBody(editor.getHTML()) }),
  });

  // New text from outside (a template picked): put it in both fields.
  const shownKey = useRef<number | null>(null);
  useEffect(() => {
    if (!subject || !body || shownKey.current === resetKey) return;
    if (shownKey.current !== null) {
      subject.commands.setContent(subjectToEditor(latestValue.current.subject), { emitUpdate: false });
      body.commands.setContent(bodyToEditor(latestValue.current.body), { emitUpdate: false });
    }
    shownKey.current = resetKey;
    emit({ subject: subject.getText(), body: editorToBody(body.getHTML()) }, true);
  }, [subject, body, resetKey]);
  const latestValue = useRef(value);
  latestValue.current = value;

  function insert(editor: Editor | null, key: string) {
    editor?.chain().focus().insertContent({ type: "variable", attrs: { key } }).run();
  }

  if (!subject || !body) return <Skeleton className="h-64 w-full rounded-lg" />;

  return (
    <div className={cn("flex min-h-0 flex-col gap-3", className)}>
      <div
        className={cn(
          "focus-within:border-ring focus-within:ring-ring/50 flex items-center gap-1 rounded-md border pr-1 pl-3 focus-within:ring-3",
          hideSubject && "hidden",
        )}
      >
        <EditorContent editor={subject} className="min-w-0 flex-1 py-2 text-sm font-medium" />
        <VariableMenu variables={variables} values={values} onPick={(k) => insert(subject, k)}>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            title="Add a variable to the subject"
            aria-label="Add a variable to the subject"
          >
            <Braces />
          </Button>
        </VariableMenu>
      </div>

      <div
        className={cn(
          "focus-within:border-ring focus-within:ring-ring/50 flex min-h-64 flex-1 flex-col rounded-md border focus-within:ring-3",
          bodyClassName,
        )}
      >
        <div className="flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1">
          <ToolButton label="Bold" active={body.isActive("bold")} onClick={() => body.chain().focus().toggleBold().run()}>
            <Bold />
          </ToolButton>
          <ToolButton label="Italic" active={body.isActive("italic")} onClick={() => body.chain().focus().toggleItalic().run()}>
            <Italic />
          </ToolButton>
          <ToolButton
            label="Underline"
            active={body.isActive("underline")}
            onClick={() => body.chain().focus().toggleUnderline().run()}
          >
            <Underline />
          </ToolButton>
          <ToolButton
            label="Heading"
            active={body.isActive("heading")}
            onClick={() => body.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 />
          </ToolButton>
          <LinkButton editor={body} />
          <span className="bg-border mx-1 h-5 w-px" />
          <ToolButton
            label="Bulleted list"
            active={body.isActive("bulletList")}
            onClick={() => body.chain().focus().toggleBulletList().run()}
          >
            <List />
          </ToolButton>
          <ToolButton
            label="Numbered list"
            active={body.isActive("orderedList")}
            onClick={() => body.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered />
          </ToolButton>
          <div className="ml-auto">
            <VariableMenu variables={variables} values={values} onPick={(k) => insert(body, k)}>
              <Button type="button" size="sm" variant="ghost" onMouseDown={(e) => e.preventDefault()}>
                <Braces /> Variable
              </Button>
            </VariableMenu>
          </div>
        </div>
        <EditorContent
          editor={body}
          className="min-h-0 flex-1 cursor-text overflow-y-auto px-3 py-2.5 text-sm"
          onClick={() => !body.isFocused && body.commands.focus()}
        />
      </div>
    </div>
  );
}

/** Subject and body with {{variables}}. Waits for the variable list, so saved {{keys}} show as chips. */
export function EmailFields(props: Props) {
  const variablesQ = useEmailVariables(!props.variables);
  const variables = props.variables ?? variablesQ.data;
  if (!variables) return <Skeleton className={cn("h-72 w-full rounded-lg", props.className)} />;
  setVariableLabels(variables);
  return <Fields {...props} variables={variables} />;
}
