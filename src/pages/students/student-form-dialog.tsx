import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Chip, ChipPicker } from "@/components/chips";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateStudent, useStudent, useUpdateStudent } from "@/hooks/use-students";
import type { ApiGender, ApiStudent, ApiStudentPayload, ApiStudentStatus } from "@/types/leads-api";

const STATUSES: { value: ApiStudentStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "graduated", label: "Graduated" },
  { value: "dropped", label: "Dropped" },
  { value: "transferred", label: "Transferred" },
];

const GENDERS: { value: ApiGender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const RELATIONS = ["Father", "Mother", "Brother", "Sister", "Spouse"];

/** The fields this form shows; nothing else is sent. */
const FIELDS = [
  "full_name",
  "phone",
  "secondary_phone",
  "email",
  "date_of_birth",
  "gender",
  "status",
  "enrolled_at",
  "address",
  "city",
  "state",
  "guardian_name",
  "guardian_phone",
  "guardian_relation",
  "emergency_contact_name",
  "emergency_contact_phone",
  "notes",
] as const satisfies readonly (keyof ApiStudentPayload)[];

type Form = Pick<ApiStudentPayload, (typeof FIELDS)[number]>;

function formFrom(student?: ApiStudent | null): Form {
  if (!student) {
    return { full_name: "", phone: "", status: "active" };
  }
  const form: Form = {};
  for (const k of FIELDS) (form as Record<string, unknown>)[k] = student[k];
  return form;
}

/**
 * Create a student who did not come through a lead, or edit one.
 * A lead becomes a student only when one of their enrollments is confirmed.
 */
export function StudentFormDialog({
  open,
  onClose,
  student,
}: {
  open: boolean;
  onClose: () => void;
  student?: ApiStudent | null;
}) {
  const editing = student != null;
  const create = useCreateStudent();
  const update = useUpdateStudent();
  const pending = create.isPending || update.isPending;
  const [form, setForm] = useState<Form>({});

  useEffect(() => {
    if (open) setForm(formFrom(student));
  }, [open, student]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const text = (k: keyof Form) => ({
    value: (form[k] as string | null | undefined) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(k, (e.target.value || null) as never),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.full_name?.trim() || !form.phone?.trim()) {
      toast.error("Full name and phone are required.");
      return;
    }
    if (!editing) {
      create.mutate(form, { onSuccess: () => onClose() });
      return;
    }
    // Send only what changed.
    const before = formFrom(student);
    const changed: ApiStudentPayload = {};
    for (const k of FIELDS) {
      if ((form[k] ?? null) !== (before[k] ?? null)) (changed as Record<string, unknown>)[k] = form[k] ?? null;
    }
    if (Object.keys(changed).length === 0) return onClose();
    update.mutate({ id: student.id, payload: changed }, { onSuccess: () => onClose() });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit student" : "New student"}</DialogTitle>
            {editing && <DialogDescription className="font-mono">{student.student_id}</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-4 py-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="st-name" required>
                Full name
              </Label>
              <Input id="st-name" autoFocus {...text("full_name")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-phone" required>
                Phone
              </Label>
              <Input id="st-phone" type="tel" {...text("phone")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-email">Email</Label>
              <Input id="st-email" type="email" {...text("email")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-phone2">Secondary phone</Label>
              <Input id="st-phone2" type="tel" {...text("secondary_phone")} />
            </div>
            <div className="grid gap-2">
              <Label>Gender</Label>
              <ChipPicker
                options={GENDERS}
                value={form.gender}
                clearable
                onChange={(v) => set("gender", v || null)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-dob">Date of birth</Label>
              <Input id="st-dob" type="date" {...text("date_of_birth")} />
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <ChipPicker
                options={STATUSES}
                value={form.status ?? "active"}
                onChange={(v) => set("status", (v || "active") as ApiStudentStatus)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-enrolled">Enrolled date</Label>
              <Input id="st-enrolled" type="date" {...text("enrolled_at")} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="st-address">Address</Label>
              <Input id="st-address" {...text("address")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-city">City</Label>
              <Input id="st-city" {...text("city")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-state">Province</Label>
              <Input id="st-state" {...text("state")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-guardian">Guardian name</Label>
              <Input id="st-guardian" {...text("guardian_name")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-guardian-phone">Guardian phone</Label>
              <Input id="st-guardian-phone" type="tel" {...text("guardian_phone")} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="st-relation">Guardian relation</Label>
              <Input id="st-relation" {...text("guardian_relation")} />
              <div className="flex flex-wrap gap-1.5">
                {RELATIONS.map((r) => (
                  <Chip
                    key={r}
                    active={form.guardian_relation === r}
                    onClick={() => set("guardian_relation", form.guardian_relation === r ? null : r)}
                  >
                    {r}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-emergency">Emergency contact</Label>
              <Input id="st-emergency" {...text("emergency_contact_name")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="st-emergency-phone">Emergency phone</Label>
              <Input id="st-emergency-phone" type="tel" {...text("emergency_contact_phone")} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="st-notes">Notes</Label>
              <Textarea id="st-notes" rows={2} {...text("notes")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} variant="brand" disabled={pending}>
              {editing ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Edit a student by id (the list rows don't carry every field). */
export function EditStudentDialog({ studentId, onClose }: { studentId: number | null; onClose: () => void }) {
  const { data: student } = useStudent(studentId);
  return (
    <StudentFormDialog
      open={studentId != null && student?.id === studentId}
      student={student?.id === studentId ? student : null}
      onClose={onClose}
    />
  );
}
