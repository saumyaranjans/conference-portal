import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  DataTable,
  PageHeader,
  Section,
  StatCard,
  formatDate,
} from "@/components/ui/Primitives";
import { SubmissionAnalytics } from "@/components/SubmissionAnalytics";
import { OnlineRegistrations } from "@/components/OnlineRegistrations";
import { EditorialOfficeOverview } from "@/components/EditorialOfficeOverview";
import type { Profile } from "@/lib/types";

async function allRows(query: () => any): Promise<any[]> {
  const rows: any[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await query().order("id").range(start, start + 499);
    if (error) throw new Error("Editorial dashboard data is unavailable. Please refresh.");
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 500) return rows;
  }
}

export default async function AdminDashboard() {
  await requireRole("admin");
  const supabase = await createClient();
  const admin = createAdminClient();

  const [{ data: confStats }, { data: profiles }, subs, overdueRows, { data: audit }] =
    await Promise.all([
      supabase.from("conference_stats").select("*"),
      supabase.from("profiles").select("*"),
      allRows(() => supabase.from("submissions").select("id,paper_id,title,stage,status,is_test,submission_type,participation_mode,author_id,assigned_editor_id,editor_accepted_at,full_paper_submitted_at,similarity_index,ai_percentage,tracks(name,code)").eq("is_test", false).neq("status", "draft")),
      allRows(() => supabase.from("assignments").select("id,submission_id").lt("due_date", new Date().toISOString()).neq("status", "submitted")),
      admin
        .from("audit_log")
        .select("*, profiles(full_name, email)")
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

  const totals = ((confStats ?? []) as any[])[0] ?? {};
  const users = (profiles ?? []) as Profile[];

  const roleCount = (role: string) =>
    users.filter((u) => u.roles.includes(role as any)).length;

  return (
    <>
      <PageHeader
        title="Editorial Office"
        subtitle="System-wide health, users, and the audit trail."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/announcements" className="btn-primary">
              New announcement
            </Link>
            <a href="/api/reports/submissions" className="btn-secondary">
              Export submissions CSV
            </a>
          </div>
        }
      />

      <EditorialOfficeOverview
        rows={subs as any[]}
        overdueIds={[...new Set((overdueRows as any[]).map((r) => r.submission_id))] as string[]}
      />

      <OnlineRegistrations />

      <Section title="Submission analytics">
        <SubmissionAnalytics rows={(subs ?? []) as any} showChoices />
      </Section>

      <Section title="Users">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Counts only — Users & Roles lives under Convener now. */}
          <StatCard label="Total users" value={users.length} />
          <StatCard label="Authors" value={roleCount("author")} />
          <StatCard label="Reviewers" value={roleCount("reviewer")} />
          <StatCard label="Track Editors" value={roleCount("editor")} />
          <StatCard label="Conveners" value={roleCount("chief")} />
        </div>
        {users.filter((u) => !u.is_active).length > 0 && (
          <p className="text-sm text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mt-4">
            {users.filter((u) => !u.is_active).length} deactivated account(s).
            Roles and account status are managed by the Convener.
          </p>
        )}
      </Section>

      <Section title="Recent activity">
        <DataTable headers={["When", "Actor", "Action", "Entity"]}>
          {((audit ?? []) as any[]).map((a) => (
            <tr key={a.id}>
              <td className="td text-slate-500 whitespace-nowrap">
                {new Date(a.created_at).toLocaleString()}
              </td>
              <td className="td">
                {a.profiles?.full_name || a.profiles?.email || "system"}
              </td>
              <td className="td font-mono text-xs">{a.action}</td>
              <td className="td text-slate-500">{a.entity}</td>
            </tr>
          ))}
          {((audit ?? []) as any[]).length === 0 && (
            <tr>
              <td className="td text-slate-500" colSpan={4}>
                No activity recorded yet.
              </td>
            </tr>
          )}
        </DataTable>
      </Section>
    </>
  );
}
