import assert from "node:assert/strict";
import test from "node:test";
import { createSessionToken } from "@/lib/session";

test("production sessions require an explicit AUTH_SECRET", () => {
  const previousNodeEnv = process.env["NODE_ENV"];
  const previousAuthSecret = process.env.AUTH_SECRET;
  Reflect.set(process.env, "NODE_ENV", "production");
  delete process.env.AUTH_SECRET;

  try {
    assert.throws(() => createSessionToken("test-user"), /AUTH_SECRET must be configured/);
  } finally {
    if (previousNodeEnv === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Reflect.set(process.env, "NODE_ENV", previousNodeEnv);
    if (previousAuthSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousAuthSecret;
  }
});
