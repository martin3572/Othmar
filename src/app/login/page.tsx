import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getCurrentUser } from "@/lib/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.character ? "/game" : "/create-character");

  const { next } = await searchParams;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Continue your character in the game world."
      footer={
        <>
          No account yet?{" "}
          <Link className="text-bronze hover:underline" href="/register">
            Register
          </Link>
        </>
      }
    >
      <AuthForm mode="login" action={loginAction} next={next} />
    </AuthShell>
  );
}
