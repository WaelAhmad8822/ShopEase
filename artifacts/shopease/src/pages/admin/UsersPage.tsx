import { useState } from "react";
import Layout from "@/components/Layout";
import { useAdminListUsers, useAdminUpdateUserRole } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Users } from "lucide-react";

const ROLE_COLORS: Record<string, string> = {
  customer: "bg-blue-50 text-blue-700",
  seller: "bg-purple-50 text-purple-700",
  admin: "bg-red-50 text-red-700",
};

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const { data, refetch } = useAdminListUsers({ params: { page, limit: 20 } });
  const updateRole = useAdminUpdateUserRole();
  const { toast } = useToast();

  const users = data?.data ?? [];

  function handleRoleChange(userId: string, role: string) {
    updateRole.mutate({ userId, data: { role } }, {
      onSuccess: () => { toast({ title: `Role updated to ${role}` }); refetch(); },
      onError: () => toast({ title: "Failed to update role", variant: "destructive" }),
    });
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-serif font-bold text-foreground mb-8">User Management</h1>
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {users.length === 0 ? (
            <div className="text-center py-16"><Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">No users yet</p></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    {["User", "Email", "Phone", "Role", "Joined", "Change Role"].map(h => (
                      <th key={h} className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u: any) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                            {u.fullName?.[0]?.toUpperCase() ?? "?"}
                          </div>
                          <span className="font-medium text-foreground">{u.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.phone ?? "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${ROLE_COLORS[u.role] ?? "bg-muted text-muted-foreground"}`}>{u.role}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={e => handleRoleChange(u.id, e.target.value)}
                          className="text-xs bg-background border border-border rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-ring"
                        >
                          <option value="customer">customer</option>
                          <option value="seller">seller</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {(data?.totalPages ?? 1) > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Prev</button>
            <span className="px-4 py-2 text-sm text-muted-foreground">{page} / {data?.totalPages}</span>
            <button disabled={page === data?.totalPages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 text-sm border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Next</button>
          </div>
        )}
      </div>
    </Layout>
  );
}
