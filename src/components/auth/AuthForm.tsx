"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/Field";
import type { AuthActionState } from "@/app/actions/auth";

type AuthFormProps = {
  mode: "login" | "register";
  action: (state: AuthActionState, formData: FormData) => Promise<AuthActionState>;
  next?: string;
};

const initialState: AuthActionState = { error: null };

export function AuthForm({ mode, action, next }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const isLogin = mode === "login";

  return (
    <form action={formAction} className="space-y-4">
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {state.error ? (
        <p className="rounded-sm border border-rust/60 bg-rust/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}

      <Field label="Wanderer name" name="username" placeholder="the name you bear" required minLength={3} />
      <Field
        label="Secret word"
        name="password"
        type="password"
        placeholder="at least 8 characters"
        required
        minLength={8}
      />

      {!isLogin ? (
        <Field
          label="Confirm secret word"
          name="confirmPassword"
          type="password"
          placeholder="repeat your secret word"
          required
          minLength={8}
        />
      ) : null}

      <button className="btn-primary mt-2 w-full" type="submit" disabled={pending}>
        {pending ? "The gate stirs..." : isLogin ? "Enter the Realm" : "Bind Your Name"}
      </button>
    </form>
  );
}