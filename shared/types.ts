import type {
  BackdropType,
  BowlStyle,
  GarnishType,
  PooType,
  TopperType,
  UnlockMode,
} from "./catalog";

export interface UnlockState {
  isUnlocked: boolean;
  reason: "instant" | "force_unlocked" | "date_reached" | "date_locked" | "clog_reached" | "clog_locked";
  remainingCount: number | null;
  unlocksAt: number | null;
}

export interface ToiletPublic {
  slug: string;
  ownerName: string;
  bowlStyle: BowlStyle;
  topper: TopperType;
  backdrop: BackdropType;
  unlockMode: UnlockMode;
  unlockAt: number | null;
  unlockCount: number | null;
  forceUnlocked: boolean;
  isClosed: boolean;
  hasPin: boolean;
  isOwner: boolean;
  isAccountOwned: boolean;
  pooCount: number;
  unlockState: UnlockState;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
}

export type PooVisibility = "readable" | "time_locked" | "owner_only";

export interface PooPublic {
  id: string;
  pooType: PooType;
  garnish: GarnishType;
  senderName: string;
  isAnonymous: boolean;
  isSecret: boolean;
  visibility: PooVisibility;
  message: string | null;
  slotSeed: number;
  createdAt: number;
}

export interface CreateToiletRequest {
  ownerName: string;
  bowlStyle: BowlStyle;
  topper: TopperType;
  backdrop: BackdropType;
  unlockMode: UnlockMode;
  unlockAt?: number | null;
  unlockCount?: number | null;
  pin?: string;
}

export interface CreateToiletResponse {
  slug: string;
  ownerToken: string;
  toilet: ToiletPublic;
}

export interface UpdateToiletRequest {
  isClosed?: boolean;
  forceUnlocked?: boolean;
  bowlStyle?: BowlStyle;
  topper?: TopperType;
  backdrop?: BackdropType;
  pin?: string;
}

export interface DropPooRequest {
  pooType: PooType;
  garnish?: GarnishType;
  senderName?: string;
  isAnonymous?: boolean;
  isSecret?: boolean;
  message: string;
  website?: string; // Honeypot field — must stay empty
}

export interface DropPooResponse {
  poo: PooPublic;
  pooCount: number;
  unlockState: UnlockState;
}

export interface PooListResponse {
  items: PooPublic[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  unlockState: UnlockState;
  isOwner: boolean;
}

export interface AuthRequest {
  ownerToken?: string;
  pin?: string;
  useDevice?: boolean;
  useAccount?: boolean;
}

export interface AuthUser {
  id: string;
  provider: "google";
  displayName: string;
  avatarUrl: string | null;
}

export interface MeResponse {
  user: AuthUser | null;
  toilet: ToiletPublic | null;
  oauthEnabled: boolean;
}

export interface MyToiletResponse {
  toilet: ToiletPublic | null;
}

export interface ToiletViewResponse {
  toilet: ToiletPublic;
  poos: PooListResponse;
}

export interface ApiErrorBody {
  error: string;
  code: string;
  retryAfterSec?: number;
  existingSlug?: string;
}
