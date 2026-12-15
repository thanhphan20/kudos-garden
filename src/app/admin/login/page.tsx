import { EntryScreen } from "@/features/workspace/EntryScreen";
import { LoginForm } from "@/features/admin/LoginForm";

export default function AdminLogin() {
  return (
    <EntryScreen title="Admin sign in">
      <p className="text-sm text-ink-2">
        For garden owners and admins. Visitors don&apos;t need an account.
      </p>
      <LoginForm />
    </EntryScreen>
  );
}
