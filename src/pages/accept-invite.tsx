import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";

/** The page an invite email links to: confirm the email by setting a password. */
export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const invite = useQuery({
    queryKey: ["invite", uid, token],
    queryFn: () => authService.checkInvite(uid, token),
    enabled: !!uid && !!token,
    retry: false,
    staleTime: Infinity,
  });

  if (!uid || !token) return <Navigate to="/login" replace />;

  const accept = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    void (async () => {
      try {
        const res = await authService.acceptInvite({
          uid,
          token,
          new_password: newPassword,
          confirm_new_password: confirm,
        });
        toast.success(res.detail);
        navigate("/login", { replace: true, state: { email: res.email } });
      } catch (err) {
        toast.error(apiErrorMessage(err, "Couldn't set the password."));
      } finally {
        setBusy(false);
      }
    })();
  };

  const back = (
    <div className="mt-6 text-center">
      <Link
        to="/login"
        className="font-general-sans cursor-pointer text-sm text-[#676a79] underline-offset-2 hover:text-[#26272c] hover:underline"
      >
        Back to sign in
      </Link>
    </div>
  );

  if (invite.isLoading) {
    return (
      <AuthLayout title="Set your password" description="Confirm your email to sign in.">
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </AuthLayout>
    );
  }

  if (invite.isError || !invite.data) {
    return (
      <AuthLayout title="Link expired" description={apiErrorMessage(invite.error, "This invite link doesn't work.")}>
        {back}
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={`Welcome, ${invite.data.name}`} description="Set a password to confirm your email and sign in.">
      <form onSubmit={accept} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="ai-email">Email</Label>
          <Input id="ai-email" type="email" value={invite.data.email} readOnly disabled autoComplete="username" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ai-np" required>
            Password
          </Label>
          <Input
            id="ai-np"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ai-cp" required>
            Confirm password
          </Label>
          <Input
            id="ai-cp"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button loading={busy} type="submit" className="hover:bg-primary-600 w-full">
          Set password
        </Button>
      </form>
      {back}
    </AuthLayout>
  );
}
