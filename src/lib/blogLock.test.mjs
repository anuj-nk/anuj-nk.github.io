// Run: node --test src/lib/blogLock.test.mjs (Node 22.18+)
import assert from "node:assert/strict";
import test from "node:test";
import { lock, unlock } from "./blogLock.ts";

test("only the exact passcode unlocks", async () => {
  const payload = await lock("<p>héllo 👋</p>", "012345");
  assert.equal(await unlock(payload, "012345"), "<p>héllo 👋</p>");
  await assert.rejects(unlock(payload, "12345"));
});
