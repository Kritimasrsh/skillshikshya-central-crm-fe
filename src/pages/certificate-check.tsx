import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { BadgeCheck, CircleX } from "lucide-react";
import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/leads-format";
import { cn } from "@/lib/utils";
import type { CertificateCheck } from "@/types/certificates";

/** Anyone with a certificate number can check it here: no sign in. */
export default function CertificateCheckPage() {
  const { number = "" } = useParams();
  const page = useQuery({
    queryKey: ["public-certificate", number],
    queryFn: async () =>
      (await axios.get<CertificateCheck>(`/api/public/certificates/${encodeURIComponent(number)}/`)).data,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const data = page.data;

  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    if (data) document.title = `Certificate ${data.number} · ${data.organisation.name}`;
  }, [data]);

  const valid = data?.status === "valid";
  const rows = data
    ? [
        ["Certificate No", data.number],
        ["Name", data.student_name],
        ["Course", data.course_name],
        ["Batch", data.batch_name],
        ["Started", data.start_date ? formatDate(data.start_date) : ""],
        ["Completed", formatDate(data.completed_on)],
      ].filter(([, v]) => v)
    : [];

  return (
    <div className="bg-muted/30 min-h-dvh">
      <div className="mx-auto max-w-xl space-y-4 px-4 pb-12">
        <header className="flex h-16 items-center">
          {data?.organisation.logo_url ? (
            <img src={data.organisation.logo_url} alt={data.organisation.name} className="h-8 w-auto" />
          ) : (
            <span className="font-heading text-lg font-semibold">{data?.organisation.name ?? ""}</span>
          )}
        </header>
        {page.isLoading ? (
          <Skeleton className="h-64 rounded-2xl" />
        ) : !data ? (
          <section className="bg-card rounded-2xl border p-6 text-center">
            <CircleX className="text-destructive mx-auto size-10" />
            <p className="font-heading mt-3 text-xl font-semibold">Certificate not found</p>
            <p className="text-muted-foreground mt-1 font-mono text-sm">{number}</p>
          </section>
        ) : (
          <section className="bg-card rounded-2xl border p-6">
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl p-3",
                valid ? "bg-emerald-500/10 text-emerald-800" : "bg-destructive/10 text-destructive",
              )}
            >
              {valid ? <BadgeCheck className="size-7 shrink-0" /> : <CircleX className="size-7 shrink-0" />}
              <p className="font-semibold">{valid ? "Valid certificate" : "Cancelled certificate"}</p>
            </div>
            <dl className="mt-5 divide-y">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
