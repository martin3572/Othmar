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
      title="Bind Your Name"
      subtitle="Claim a name and a secret word before the road takes you into the forgotten kingdom."
      footer={
        <>
          Already sworn?{" "}
          <Link className="text-[#d6b07a] underline decoration-[#8a6a3f]/60 underline-offset-4 hover:text-[#f0d49a]" href="/login">
            Enter the realm
          </Link>
        </>
      }
    >
      <AuthForm mode="register" action={registerAction} />
    </AuthShell>
  );
}