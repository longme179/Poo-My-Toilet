import { describe, expect, it } from "vitest";
import {
  constantTimeEqualHex,
  generateSlug,
  generateToken,
  hashPin,
  sha256Hex,
  verifyPin,
} from "../worker/lib/crypto";

describe("worker/lib/crypto", () => {
  it("generates unambiguous URL-safe slugs and high-entropy tokens", () => {
    const slug = generateSlug(8);
    expect(slug).toMatch(/^[a-z2-9]{8}$/);
    expect(slug).not.toMatch(/[01lo]/);

    const tokenA = generateToken(32);
    const tokenB = generateToken(32);
    expect(tokenA.length).toBeGreaterThanOrEqual(40);
    expect(tokenA).not.toBe(tokenB);
  });

  it("hashes and verifies PBKDF2 PINs with per-PIN random salts", async () => {
    const hash1 = await hashPin("80085");
    const hash2 = await hashPin("80085");
    expect(hash1).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(hash1).not.toBe(hash2);

    expect(await verifyPin("80085", hash1)).toBe(true);
    expect(await verifyPin("wrong", hash1)).toBe(false);
    expect(await verifyPin("80085", "corrupted")).toBe(false);
  });

  it("compares SHA-256 hex digests in constant time", async () => {
    const a = await sha256Hex("golden-plunger");
    const b = await sha256Hex("golden-plunger");
    const c = await sha256Hex("other-plunger");
    expect(constantTimeEqualHex(a, b)).toBe(true);
    expect(constantTimeEqualHex(a, c)).toBe(false);
    expect(constantTimeEqualHex(a, "short")).toBe(false);
  });
});
