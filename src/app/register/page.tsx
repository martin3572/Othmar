import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getCurrentUser } from "@/lib/auth";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.character ? "/game" : "/create-character");

  return (
    <AuthShell
      title="Create account"
      subtitle="A username and password are enough to begin."
      footer={
        <>
          Already registered?{" "}
          <Link className="text-bronze hover:underline" href="/login">
            Sign in
          </Link>
        </>
      }
    >
      <AuthForm mode="register" action={registerAction} />
    </AuthShell>
  );
}
