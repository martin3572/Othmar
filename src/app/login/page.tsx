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
      title="Return to the Ash"
      subtitle="Speak your name and secret word to cross back into Othmar."
      footer={
        <>
          No name sworn yet?{" "}
          <Link className="text-[#d6b07a] underline decoration-[#8a6a3f]/60 underline-offset-4 hover:text-[#f0d49a]" href="/register">
            Bind your name
          </Link>
        </>
      }
    >
      <AuthForm mode="login" action={loginAction} next={next} />
    </AuthShell>
  );
}