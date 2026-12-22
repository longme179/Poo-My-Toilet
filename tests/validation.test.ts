import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  BACKDROPS,
  BOWL_STYLES,
  GARNISHES,
  POO_TYPES,
  TOPPERS,
  getClogTier,
} from "@shared/catalog";
import {
  computeUnlockState,
  validateAuthPayload,
  validateCreateToilet,
  validateDropPoo,
} from "@shared/validation";
import { TRANSLATIONS } from "../src/i18n/translations";

describe("shared/validation", () => {
  const now = 1_700_000_000_000;

  it("validates create toilet payloads and rejects bad fields", () => {
    const valid = validateCreateToilet(
      {
        ownerName: "  Long  ",
        bowlStyle: "gold",
        topper: "duck",
        backdrop: "nightclub",
        unlockMode: "clog",
        unlockCount: 5,
        pin: "123456",
      },
      now,
    );
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.value.ownerName).toBe("Long");
      expect(valid.value.unlockCount).toBe(5);
      expect(valid.value.pin).toBe("123456");
    }

    const fourCharNewPin = validateCreateToilet(
      {
        ownerName: "Long",
        bowlStyle: "classic",
        topper: "duck",
        backdrop: "subway",
        unlockMode: "instant",
        pin: "1234",
      },
      now,
    );
    expect(fourCharNewPin.ok).toBe(false);

    const pastDate = validateCreateToilet(
      {
        ownerName: "Long",
        bowlStyle: "classic",
        topper: "duck",
        backdrop: "subway",
        unlockMode: "date",
        unlockAt: now - 5_000,
      },
      now,
    );
    expect(pastDate.ok).toBe(false);

    const badBowl = validateCreateToilet(
      {
        ownerName: "Long",
        bowlStyle: "invalid_bowl_style",
        topper: "duck",
        backdrop: "subway",
        unlockMode: "instant",
      },
      now,
    );
    expect(badBowl.ok).toBe(false);

    const shortPin = validateCreateToilet(
      {
        ownerName: "Long",
        bowlStyle: "classic",
        topper: "duck",
        backdrop: "subway",
        unlockMode: "instant",
        pin: "12",
      },
      now,
    );
    expect(shortPin.ok).toBe(false);
  });

  it("validates drop poo payloads including honeypot and anonymity", () => {
    const bot = validateDropPoo({
      pooType: "classic",
      senderName: "Bot",
      message: "Buy stuff",
      website: "https://spam.example",
    });
    expect(bot.ok).toBe(false);
    if (!bot.ok) expect(bot.code).toBe("SPAM_DETECTED");

    const anon = validateDropPoo({
      pooType: "ninja",
      garnish: "crown",
      isAnonymous: true,
      isSecret: true,
      message: "Secret roast!",
    });
    expect(anon.ok).toBe(true);
    if (anon.ok) {
      expect(anon.value.senderName).toBe("");
      expect(anon.value.isAnonymous).toBe(true);
    }

    const missingName = validateDropPoo({
      pooType: "classic",
      isAnonymous: false,
      senderName: "   ",
      message: "Hello",
    });
    expect(missingName.ok).toBe(false);
  });

  it("computes unlock state accurately across instant, date, clog, and forceUnlocked", () => {
    expect(
      computeUnlockState(
        { unlockMode: "instant", unlockAt: null, unlockCount: null, forceUnlocked: false },
        0,
        now,
      ).isUnlocked,
    ).toBe(true);

    const lockedDate = computeUnlockState(
      { unlockMode: "date", unlockAt: now + 60_000, unlockCount: null, forceUnlocked: false },
      10,
      now,
    );
    expect(lockedDate.isUnlocked).toBe(false);
    expect(lockedDate.reason).toBe("date_locked");

    const forcedDate = computeUnlockState(
      { unlockMode: "date", unlockAt: now + 60_000, unlockCount: null, forceUnlocked: true },
      0,
      now,
    );
    expect(forcedDate.isUnlocked).toBe(true);
    expect(forcedDate.reason).toBe("force_unlocked");

    const clogLocked = computeUnlockState(
      { unlockMode: "clog", unlockAt: null, unlockCount: 5, forceUnlocked: false },
      3,
      now,
    );
    expect(clogLocked.isUnlocked).toBe(false);
    expect(clogLocked.remainingCount).toBe(2);

    const clogReached = computeUnlockState(
      { unlockMode: "clog", unlockAt: null, unlockCount: 5, forceUnlocked: false },
      5,
      now,
    );
    expect(clogReached.isUnlocked).toBe(true);
    expect(clogReached.reason).toBe("clog_reached");
  });

  it("escalates clog tiers cleanly", () => {
    expect(getClogTier(0).key).toBe("clean");
    expect(getClogTier(3).key).toBe("fresh");
    expect(getClogTier(8).hasFlies).toBe(true);
    expect(getClogTier(15).hasStink).toBe(true);
    expect(getClogTier(22).isOverflowing).toBe(true);
  });

  it("validates auth payloads", () => {
    expect(validateAuthPayload({ pin: "9999" }).ok).toBe(true);
    expect(validateAuthPayload({ ownerToken: "a".repeat(32) }).ok).toBe(true);
    expect(validateAuthPayload({ pin: "1" }).ok).toBe(false);
  });

  it("ensures all catalog assets have WebP textures/backdrops on disk and complete EN/VI translations", () => {
    for (const b of BOWL_STYLES) {
      const texPath = new URL(`../public/assets/textures/${b}.webp`, import.meta.url);
      expect(existsSync(texPath), `Missing texture for bowl: ${b}`).toBe(true);
      expect(statSync(texPath).size).toBeGreaterThan(500);
      expect(TRANSLATIONS.en.bowls[b]).toBeTruthy();
      expect(TRANSLATIONS.vi.bowls[b]).toBeTruthy();
    }
    for (const bg of BACKDROPS) {
      const bgPath = new URL(`../public/assets/backdrops/${bg}.webp`, import.meta.url);
      expect(existsSync(bgPath), `Missing backdrop for theme: ${bg}`).toBe(true);
      expect(statSync(bgPath).size).toBeGreaterThan(5000);
      expect(TRANSLATIONS.en.backdrops[bg]).toBeTruthy();
      expect(TRANSLATIONS.vi.backdrops[bg]).toBeTruthy();
    }
    for (const tp of TOPPERS) {
      expect(TRANSLATIONS.en.toppers[tp]).toBeTruthy();
      expect(TRANSLATIONS.vi.toppers[tp]).toBeTruthy();
    }
    for (const p of POO_TYPES) {
      expect(TRANSLATIONS.en.poos[p]).toBeTruthy();
      expect(TRANSLATIONS.vi.poos[p]).toBeTruthy();
    }
    for (const g of GARNISHES) {
      expect(TRANSLATIONS.en.garnishes[g]).toBeTruthy();
      expect(TRANSLATIONS.vi.garnishes[g]).toBeTruthy();
    }
  });
});
