import { FileAudio, X } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Same limit as the server (apps/lead/voice_notes.py CALL_MAX_BYTES). */
const MAX_RECORDING_BYTES = 25 * 1024 * 1024;
const RECORDING_ACCEPT = "audio/*,.mp3,.m4a,.wav,.ogg,.oga,.opus,.aac,.webm";

const DURATION_CHIPS = [
  { label: "30s", minutes: "0.5" },
  { label: "1m", minutes: "1" },
  { label: "2m", minutes: "2" },
  { label: "5m", minutes: "5" },
  { label: "10m", minutes: "10" },
  { label: "15m", minutes: "15" },
];

function sizeText(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Call length in minutes, with one-tap lengths. */
export function DurationField({ value, onChange }: { value: string; onChange: (minutes: string) => void }) {
  return (
    <div className="grid gap-2">
      <Label>Duration (minutes)</Label>
      <Input type="number" min={0} step={0.5} placeholder="e.g. 4" value={value} onChange={(e) => onChange(e.target.value)} />
      <div className="flex flex-wrap gap-1.5">
        {DURATION_CHIPS.map((c) => (
          <button
            key={c.label}
            type="button"
            aria-pressed={value === c.minutes}
            onClick={() => onChange(c.minutes)}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
              value === c.minutes
                ? "border-brand-container bg-brand-fixed-dim/20 text-brand-container"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Pick a call recording file from the computer or phone. */
export function RecordingPicker({
  file,
  onChange,
  label = "Recording",
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);

  function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_RECORDING_BYTES) {
      toast.error("The recording is too large (25 MB at most).");
      return;
    }
    onChange(f);
  }

  return (
    <div className="grid gap-2">
      {label && <Label>{label}</Label>}
      <input
        ref={input}
        type="file"
        accept={RECORDING_ACCEPT}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {file ? (
        <div className="flex h-9 items-center gap-2 rounded-md border px-3 text-sm">
          <FileAudio className="text-muted-foreground size-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate" title={file.name}>
            {file.name}
          </span>
          <span className="text-muted-foreground shrink-0 text-xs">{sizeText(file.size)}</span>
          <Button type="button" variant="ghost" size="icon" className="size-6" title="Remove" onClick={() => onChange(null)}>
            <X className="size-3.5" />
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" className="justify-start font-normal" onClick={() => input.current?.click()}>
          <FileAudio /> Choose file
        </Button>
      )}
    </div>
  );
}

/** Follow-up day (required when `required`) and an optional time; two grid cells. */
export function FollowUpWhenFields({
  date,
  time,
  onDate,
  onTime,
  dateLabel = "Date",
  required = false,
}: {
  date: string;
  time: string;
  onDate: (v: string) => void;
  onTime: (v: string) => void;
  dateLabel?: string;
  required?: boolean;
}) {
  return (
    <>
      <div className="grid gap-2">
        <Label required={required}>{dateLabel}</Label>
        <Input
          type="date"
          value={date}
          onChange={(e) => {
            onDate(e.target.value);
            if (!e.target.value) onTime("");
          }}
        />
      </div>
      <div className="grid gap-2">
        <Label>Time</Label>
        <Input type="time" value={time} disabled={!date} onChange={(e) => onTime(e.target.value)} />
      </div>
    </>
  );
}
