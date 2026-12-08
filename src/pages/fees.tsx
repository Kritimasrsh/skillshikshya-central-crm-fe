import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Mail,
  Phone,
  Receipt,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Chip } from "@/components/chips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage, fieldErrorsOf } from "@/lib/api";
import { formatDate, formatNPR } from "@/lib/leads-format";
import { cn } from "@/lib/utils";

/**
 * The student's fee page, opened from the link in their emails. No sign in:
 * the code in the address is the key. Shows what is paid and due today and
 * every invoice and receipt to download, and Pay online (Fonepay) when it is on.
 */

type DueStatus = "paid" | "part_paid" | "due" | "late";

interface FeePage {
  organisation: {
    name: string;
    logo_url: string;
    phone: string;
    email: string;
    website: string;
    address: string;
  };
  name: string;
  student_id: string;
  course: string;
  status: string;
  status_label: string;
  batch: {
    name: string;
    starts_on: string | null;
    class_time: string;
    mode: string;
  } | null;
  course_fee: string;
  discount: string;
  amount_to_pay: string;
  paid: string;
  due: string;
  next_due: { due_on: string | null; amount: string } | null;
  schedule: {
    due_on: string | null;
    amount: string;
    paid: string;
    left: string;
    status: DueStatus;
  }[];
  documents: {
    number: string;
    kind: "invoice" | "receipt";
    date: string;
    amount: string;
  }[];
  pay_online: boolean;
}

const STATUS_TEXT: Record<DueStatus, string> = {
  paid: "Paid",
  part_paid: "Part paid",
  due: "Due",
  late: "Late",
};
const STATUS_TONE: Record<DueStatus, string> = {
  paid: "bg-emerald-500/15 text-emerald-700",
  part_paid: "bg-sky-500/15 text-sky-700",
  due: "bg-muted text-muted-foreground",
  late: "bg-destructive/10 text-destructive",
};

const money = (value: string) => formatNPR(Number(value));

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-card rounded-2xl border p-5 sm:p-6">
      <h2 className="font-heading mb-4 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Line({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("tabular-nums", strong && "font-semibold")}>
        {value}
      </span>
    </div>
  );
}

function Header({ org }: { org?: FeePage["organisation"] }) {
  return (
    <header className="flex h-16 items-center">
      {org?.logo_url ? (
        <img src={org.logo_url} alt={org.name} className="h-8 w-auto" />
      ) : (
        <span className="font-heading text-lg font-semibold">
          {org?.name ?? ""}
        </span>
      )}
    </header>
  );
}

type PayResult = "paid" | "failed" | "checking";

const RESULT: Record<
  PayResult,
  { text: string; icon: typeof CheckCircle2; tone: string }
> = {
  paid: {
    text: "Payment received",
    icon: CheckCircle2,
    tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800",
  },
  failed: {
    text: "Payment not completed",
    icon: XCircle,
    tone: "border-destructive/30 bg-destructive/10 text-destructive",
  },
  checking: {
    text: "Payment is being checked",
    icon: Clock,
    tone: "border-amber-500/30 bg-amber-500/10 text-amber-800",
  },
};

/** What came back from Fonepay: ?payment=paid|failed|checking. */
function PaymentResult() {
  const [params, setParams] = useSearchParams();
  const result = params.get("payment") as PayResult | null;
  if (!result || !(result in RESULT)) return null;
  const { text, icon: Icon, tone } = RESULT[result];
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium",
        tone,
      )}
    >
      <Icon className="size-5 shrink-0" />
      <span className="flex-1">{text}</span>
      <button
        type="button"
        aria-label="Close"
        className="rounded-full p-1 opacity-70 hover:opacity-100"
        onClick={() => {
          params.delete("payment");
          setParams(params, { replace: true });
        }}
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

// The student is sent only to Fonepay's own pages.
const FONEPAY = /^https:\/\/(dev-)?clientapi\.fonepay\.com\//;

type AmountChoice = "next" | "full" | "other";

function PayOnline({
  code,
  due,
  nextDue,
}: {
  code: string;
  due: number;
  nextDue: number | null;
}) {
  const showNext = nextDue != null && nextDue > 0 && nextDue < due;
  const [choice, setChoice] = useState<AmountChoice>(showNext ? "next" : "full");
  const [other, setOther] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const amount =
    choice === "next" && nextDue != null
      ? nextDue
      : choice === "full"
        ? due
        : Number(other);
  const ready = Number.isFinite(amount) && amount >= 1 && amount <= due;

  function pick(next: AmountChoice) {
    setChoice(next);
    setError("");
  }

  async function pay() {
    if (!ready) {
      setError(
        amount > due ? `Enter up to ${formatNPR(due)}.` : "Enter an amount.",
      );
      return;
    }
    setSending(true);
    setError("");
    try {
      const { data } = await axios.post<{ redirect_url: string }>(
        `/api/public/fees/${encodeURIComponent(code)}/pay/`,
        { amount: amount.toFixed(2) },
      );
      if (!FONEPAY.test(data.redirect_url)) throw new Error("bad address");
      window.location.assign(data.redirect_url);
    } catch (err) {
      setSending(false);
      setError(
        fieldErrorsOf(err).amount ??
          apiErrorMessage(err, "Couldn't start the payment. Try again."),
      );
    }
  }

  return (
    <section className="bg-card rounded-2xl border p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-semibold">Pay online</h2>
        <span className="text-muted-foreground text-xs font-medium">
          Fonepay
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {showNext && (
          <Chip active={choice === "next"} onClick={() => pick("next")}>
            Next due · {formatNPR(nextDue)}
          </Chip>
        )}
        <Chip active={choice === "full"} onClick={() => pick("full")}>
          Full balance · {formatNPR(due)}
        </Chip>
        <Chip active={choice === "other"} onClick={() => pick("other")}>
          Other amount
        </Chip>
      </div>
      {choice === "other" && (
        <Input
          autoFocus
          type="number"
          inputMode="decimal"
          min={1}
          max={due}
          step="0.01"
          placeholder="Amount (NPR)"
          aria-label="Amount"
          aria-invalid={!!error}
          className="mt-3 sm:w-60"
          value={other}
          onChange={(e) => {
            setOther(e.target.value);
            setError("");
          }}
        />
      )}
      {error && <p className="text-destructive mt-2 text-xs">{error}</p>}
      <Button
        type="button"
        className="mt-4 w-full sm:w-auto"
        loading={sending}
        disabled={sending}
        onClick={() => void pay()}
      >
        {ready ? `Pay ${formatNPR(amount)}` : "Pay"}
      </Button>
    </section>
  );
}

export default function FeesPage() {
  const { code = "" } = useParams();
  useNoIndex();
  const page = useQuery({
    queryKey: ["public-fees", code],
    queryFn: async () =>
      (
        await axios.get<FeePage>(
          `/api/public/fees/${encodeURIComponent(code)}/`,
        )
      ).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const data = page.data;

  useEffect(() => {
    if (data) document.title = `Fees · ${data.organisation.name}`;
  }, [data]);

  if (page.isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-10">
        <Header />
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="font-heading text-xl font-semibold">Link not found</p>
      </div>
    );
  }

  const due = Number(data.due);
  const late = data.schedule
    .filter((r) => r.status === "late")
    .reduce((sum, r) => sum + Number(r.left), 0);
  const org = data.organisation;
  const documentUrl = (number: string) =>
    `/api/public/fees/${encodeURIComponent(code)}/documents/${encodeURIComponent(number)}/`;

  return (
    <div className="bg-muted/30 min-h-dvh">
      <div className="mx-auto max-w-2xl space-y-4 px-4 pb-12">
        <Header org={org} />

        <PaymentResult />

        <section className="bg-card rounded-2xl border p-5 sm:p-6">
          <p className="font-heading text-xl font-semibold">{data.name}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {[data.student_id, data.course].filter(Boolean).join(" · ")}
          </p>
          {data.batch && (
            <p className="text-muted-foreground mt-1 text-sm">
              {[
                data.batch.name,
                data.batch.class_time,
                data.batch.starts_on
                  ? `Starts ${formatDate(data.batch.starts_on)}`
                  : "",
                data.batch.mode,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}

          <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="bg-muted/50 rounded-xl p-2.5 sm:p-3">
              <p className="text-muted-foreground text-xs">Total</p>
              <p className="mt-1 text-[13px] font-semibold whitespace-nowrap tabular-nums sm:text-base">
                {money(data.amount_to_pay)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-2.5 sm:p-3">
              <p className="text-xs text-emerald-700">Paid</p>
              <p className="mt-1 text-[13px] font-semibold whitespace-nowrap text-emerald-800 tabular-nums sm:text-base">
                {money(data.paid)}
              </p>
            </div>
            <div
              className={cn(
                "rounded-xl p-2.5 sm:p-3",
                late > 0 ? "bg-destructive/10" : "bg-amber-500/10",
              )}
            >
              <p
                className={cn(
                  "text-xs",
                  late > 0 ? "text-destructive" : "text-amber-700",
                )}
              >
                Due
              </p>
              <p
                className={cn(
                  "mt-1 text-[13px] font-semibold whitespace-nowrap tabular-nums sm:text-base",
                  late > 0 ? "text-destructive" : "text-amber-800",
                )}
              >
                {money(data.due)}
              </p>
            </div>
          </div>

          {due <= 0 ? (
            <p className="mt-4 text-sm font-medium text-emerald-700">
              Paid in full
            </p>
          ) : late > 0 ? (
            <p className="text-destructive mt-4 text-sm font-medium">
              {formatNPR(late)} overdue
            </p>
          ) : data.next_due ? (
            <p className="mt-4 text-sm font-medium">
              Next: {money(data.next_due.amount)}
              {data.next_due.due_on
                ? ` on ${formatDate(data.next_due.due_on)}`
                : ""}
            </p>
          ) : null}
        </section>

        {data.pay_online && due > 0 && (
          <PayOnline
            code={code}
            due={due}
            nextDue={data.next_due ? Number(data.next_due.amount) : null}
          />
        )}

        <Section title="Fee">
          <div className="divide-y">
            <Line label="Course fee" value={money(data.course_fee)} />
            {Number(data.discount) > 0 && (
              <Line label="Discount" value={`− ${money(data.discount)}`} />
            )}
            <Line
              label="Amount to pay"
              value={money(data.amount_to_pay)}
              strong
            />
            <Line label="Paid so far" value={money(data.paid)} />
            <Line label="Due" value={money(data.due)} strong />
          </div>
        </Section>

        {data.schedule.length > 0 && (
          <Section title="Payment schedule">
            <div className="divide-y">
              {data.schedule.map((row, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium">
                      {row.due_on ? formatDate(row.due_on) : "On joining"}
                    </p>
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {money(row.amount)}
                      {Number(row.paid) > 0 && Number(row.left) > 0
                        ? ` · ${money(row.left)} left`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      STATUS_TONE[row.status],
                    )}
                  >
                    {STATUS_TEXT[row.status]}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {data.documents.length > 0 && (
          <Section title="Invoices and receipts">
            <div className="divide-y">
              {data.documents.map((doc) => (
                <a
                  key={doc.number}
                  href={documentUrl(doc.number)}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:bg-muted/50 -mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm"
                >
                  {doc.kind === "receipt" ? (
                    <Receipt className="text-muted-foreground size-4 shrink-0" />
                  ) : (
                    <FileText className="text-muted-foreground size-4 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {doc.kind === "receipt" ? "Receipt" : "Invoice"}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {doc.number} · {formatDate(doc.date)}
                    </p>
                  </div>
                  <span className="tabular-nums">{money(doc.amount)}</span>
                  <Download
                    className="text-muted-foreground size-4 shrink-0"
                    aria-label="Download"
                  />
                </a>
              ))}
            </div>
          </Section>
        )}

        {(org.phone || org.email) && (
          <footer className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-2 text-sm">
            {org.phone && (
              <a
                href={`tel:${org.phone}`}
                className="hover:text-foreground inline-flex items-center gap-1.5"
              >
                <Phone className="size-4" /> {org.phone}
              </a>
            )}
            {org.email && (
              <a
                href={`mailto:${org.email}`}
                className="hover:text-foreground inline-flex items-center gap-1.5"
              >
                <Mail className="size-4" /> {org.email}
              </a>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
