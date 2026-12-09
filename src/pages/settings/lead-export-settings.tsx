import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListPager } from "@/components/list-pager";
import { ErrorState } from "@/components/states/error-state";
import { apiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/leads-format";
import { useLeadExportSettings, useLeadExports, useSaveLeadExportSettings } from "@/hooks/use-system-settings";
import { LastSaved } from "./system-settings-parts";

/** Settings › Lead exports: email admins after an export, and every export so far. */
export function LeadExportSettingsPanel() {
  return (
    <div className="space-y-4">
      <NotifyCard />
      <ExportLog />
    </div>
  );
}

function NotifyCard() {
  const query = useLeadExportSettings();
  const save = useSaveLeadExportSettings();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Lead exports</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {query.isLoading ? (
          <Skeleton className="h-6 w-72" />
        ) : query.isError || !query.data ? (
          <ErrorState
            description={apiErrorMessage(query.error, "Couldn't load these settings.")}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Checkbox
                id="notify-admins"
                checked={query.data.notify_admins}
                disabled={save.isPending}
                onCheckedChange={(v) => save.mutate(v === true)}
              />
              <Label htmlFor="notify-admins">Email admins when leads are exported</Label>
            </div>
            <LastSaved at={query.data.updated_at} by={query.data.updated_by_name} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ExportLog() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const query = useLeadExports(page, pageSize);
  const rows = query.data?.results ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Export log</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {query.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : query.isError ? (
          <ErrorState
            description={apiErrorMessage(query.error, "Couldn't load the export log.")}
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">No exports yet.</p>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Exported by</TableHead>
                  <TableHead className="text-right">Leads</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>What</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">{formatDateTime(row.created_at)}</TableCell>
                    <TableCell>{row.exported_by_name || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.rows.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.file_type === "xlsx" ? "Excel" : "CSV"}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-md text-sm whitespace-normal">
                      {row.what}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ListPager
              page={page}
              pageSize={pageSize}
              count={query.data?.count ?? 0}
              noun="exports"
              onPage={setPage}
              onPageSize={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
