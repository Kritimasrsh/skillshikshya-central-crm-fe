import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AuthLayout } from "@/components/layout/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage } from "@/lib/api";
import { authService } from "@/services/auth.service";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const uid = params.get("uid") ?? "";
  const token = params.get("token") ?? "";
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  // A reset link without both params is invalid — send the user back to login.
  if (!uid || !token) return <Navigate to="/login" replace />;

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    void (async () => {
      try {
        const res = await authService.resetPassword({
          uid,
          token,
          new_password: newPassword,
          confirm_new_password: confirm,
        });
        toast.success(res.detail || "Password reset successfully.");
        navigate("/login", { replace: true });
      } catch (err) {
        toast.error(apiErrorMessage(err, "Could not reset password"));
      } finally {
        setBusy(false);
      }
    })();
  };

  return (
    <AuthLayout title="Reset password" description="Choose a new password for your account.">
      <form onSubmit={handleReset} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="np" required>
            New password
          </Label>
          <Input
            id="np"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cp" required>
            Confirm new password
          </Label>
          <Input
            id="cp"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button loading={busy} type="submit" className="hover:bg-primary-600 w-full">
          Reset password
        </Button>
      </form>
      <div className="mt-6 text-center">
        <Link to="/login" className="font-general-sans cursor-pointer text-sm text-[#676a79] underline-offset-2 hover:text-[#26272c] hover:underline">
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
