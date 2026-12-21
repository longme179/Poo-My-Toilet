import type {
  BackdropType,
  BowlStyle,
  ClogTierKey,
  GarnishType,
  PooType,
  TopperType,
  UnlockMode,
} from "@shared/catalog";

export type Lang = "en" | "vi";

export interface TranslationDict {
  appName: string;
  tagline: string;
  langName: string;
  langChanged: string;
  chooseLang: string;
  close: string;
  sfxOn: string;
  sfxOff: string;
  createTitle: string;
  freeBadge: string;
  autoExpiryHint: string;
  autoExpiryStatus: (dateText: string) => string;
  demoPooToast: string;
  cancelBtn: string;
  confirmDeleteBtn: string;
  ownerNameLabel: string;
  ownerNamePlaceholder: string;
  bowlLabel: string;
  topperLabel: string;
  backdropLabel: string;
  unlockModeLabel: string;
  unlockDateLabel: string;
  clogGoalLabel: string;
  pinLabel: string;
  pinPlaceholder: string;
  pinHint: string;
  installToiletCta: string;
  installing: string;
  myToiletsTitle: string;
  toiletTitle: (name: string) => string;
  pooCountLabel: (n: number) => string;
  dropPooCta: string;
  makeMyOwnCta: string;
  shareCta: string;
  storyCardCta: string;
  ownerControlsCta: string;
  imOwnerCta: string;
  previewVisitorCta: string;
  stallClosedBanner: string;
  emptyBowlPrompt: string;
  pullFlushHint: string;
  flushShort: string;
  flushHandleCta: string;
  overflowBadge: (n: number) => string;
  dragHint: string;
  notesListCta: (n: number) => string;
  marqueeItems: string[];
  pageIndicator: (page: number, total: number) => string;
  clogCtaUnlocked: string;
  clogCountdown: (remaining: number) => string;
  dateCountdownTitle: string;
  days: string;
  hours: string;
  mins: string;
  secs: string;
  dropModalTitle: (name: string) => string;
  pickPooStep: string;
  garnishStep: string;
  nicknameLabel: string;
  nicknamePlaceholder: string;
  anonymousToggle: string;
  anonymousName: string;
  secretNotice: string;
  messageLabel: string;
  messagePlaceholder: string;
  dropSubmitCta: string;
  dropping: string;
  dropSuccessToast: string;
  tpLockedDateTitle: string;
  tpLockedClogTitle: (remaining: number) => string;
  tpSecretTitle: (owner: string) => string;
  tpFromLabel: string;
  tpSaveCardCta: string;
  tpFlushCta: string;
  tpFlushedToast: string;
  ownerSheetTitle: string;
  goldenKeyWarn: string;
  friendLinkLabel: string;
  goldenLinkLabel: string;
  copyBtn: string;
  copiedToast: string;
  stallDoorLabel: string;
  stallOpenStatus: string;
  stallClosedStatus: string;
  lockStallBtn: string;
  openStallBtn: string;
  emergencyPlungeBtn: string;
  emergencyPlungeHint: string;
  emergencyPlungedToast: string;
  pinLoginTitle: string;
  pinLoginPrompt: string;
  pinLoginBtn: string;
  pinSuccessToast: string;
  deleteToiletBtn: string;
  deleteToiletConfirm: string;
  deletedToast: string;
  cardSavedToast: string;
  notFoundTitle: string;
  notFoundSub: string;
  backHomeCta: string;
  bowls: Record<BowlStyle, string>;
  toppers: Record<TopperType, string>;
  backdrops: Record<BackdropType, string>;
  poos: Record<PooType, string>;
  garnishes: Record<GarnishType, string>;
  unlockModes: Record<UnlockMode, { title: string; desc: string }>;
  clogTiers: Record<ClogTierKey, string>;
}

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  en: {
    appName: "Poo My Toilet!",
    tagline: "Share your throne. Let friends drop poos & secret toilet-paper notes.",
    langName: "English",
    langChanged: "Switched to English",
    chooseLang: "Choose Language",
    close: "Close",
    sfxOn: "SFX On",
    sfxOff: "Muted",
    createTitle: "Build Your Throne",
    freeBadge: "FREE",
    autoExpiryHint: "Auto-flushes from database after 30 days of inactivity.",
    autoExpiryStatus: (dateText) => `Auto-flushes if inactive until ${dateText} (visiting or dropping resets the 30-day timer).`,
    demoPooToast: "Demo preview! Install your own toilet below to collect real friend notes.",
    cancelBtn: "Cancel",
    confirmDeleteBtn: "Yes, Delete Forever",
    ownerNameLabel: "Whose toilet is this?",
    ownerNamePlaceholder: "e.g. Long, Linh, Dave...",
    bowlLabel: "Toilet Bowl",
    topperLabel: "Tank Topper",
    backdropLabel: "Bathroom Vibe",
    unlockModeLabel: "When can messages be read?",
    unlockDateLabel: "Unlock Date & Time",
    clogGoalLabel: "Poos needed to unclog",
    pinLabel: "Recovery PIN (Optional)",
    pinPlaceholder: "4-16 chars (optional)",
    pinHint: "We also give you a private Golden Plunger Link right after creation.",
    installToiletCta: "🚽 Install My Toilet!",
    installing: "Installing plumbing...",
    myToiletsTitle: "Your Recent Toilets",
    toiletTitle: (name) => `${name}'s Toilet`,
    pooCountLabel: (n) => `${n} ${n === 1 ? "poo" : "poos"} dropped`,
    dropPooCta: "💩 Drop a Poo",
    makeMyOwnCta: "🚽 Make My Own Toilet",
    shareCta: "📤 Copy Share Link",
    storyCardCta: "🖼️ 9:16 Story Card",
    ownerControlsCta: "🔑 Plunger Controls",
    imOwnerCta: "🔑 I'm the Owner",
    previewVisitorCta: "👀 Preview as Friend",
    stallClosedBanner: "🔒 Stall door is locked — no new poos right now.",
    emptyBowlPrompt: "Sparkly clean! Be the first hero to drop a poo here.",
    pullFlushHint: "Pull the flush lever to suck floor poos back in & re-drop!",
    flushShort: "FLUSH",
    flushHandleCta: "🌀 Flush & Re-Drop!",
    overflowBadge: (n) => `${n} ON FLOOR!`,
    dragHint: "TAP POO TO READ · DRAG TO DIG",
    notesListCta: (n) => `📋 All Notes (${n})`,
    marqueeItems: [
      "POO MY TOILET!",
      "2D PHYSICS WATER BOWL",
      "NO LIMIT — OVERFLOW ONTO THE FLOOR",
      "PULL FLUSH TO SUCK & RE-DROP",
    ],
    pageIndicator: (page, total) => `Batch ${page} / ${total}`,
    clogCtaUnlocked: "🎉 Unclogged! Tap any poo to unroll the toilet paper.",
    clogCountdown: (remaining) => `🚽 Needs ${remaining} more ${remaining === 1 ? "poo" : "poos"} to unclog & reveal notes!`,
    dateCountdownTitle: "Hold it in! Notes unlock in:",
    days: "Days",
    hours: "Hrs",
    mins: "Min",
    secs: "Sec",
    dropModalTitle: (name) => `Drop a Poo on ${name}'s Toilet`,
    pickPooStep: "1. Pick your Poo",
    garnishStep: "2. Optional Garnish",
    nicknameLabel: "Your Nickname",
    nicknamePlaceholder: "Your name or alter ego...",
    anonymousToggle: "Go Anonymous (Mystery Pooper)",
    anonymousName: "Mystery Pooper",
    secretNotice: "Only the toilet owner can read your note.",
    messageLabel: "Toilet Paper Note",
    messagePlaceholder: "Roast them, hype them up, or confess something unhinged...",
    dropSubmitCta: "💩 Plop It In!",
    dropping: "Dropping...",
    dropSuccessToast: "SPLASH! Your poo landed safely.",
    tpLockedDateTitle: "⏳ Hold It In! This note is time-locked.",
    tpLockedClogTitle: (rem) => `🚽 Still sealed! Needs ${rem} more poos to unclog.`,
    tpSecretTitle: (owner) => `🔒 Stink-Sealed! Only ${owner} can unroll this toilet paper.`,
    tpFromLabel: "Dropped by",
    tpSaveCardCta: "📸 Save TP Card",
    tpFlushCta: "🗑️ Flush This Turd",
    tpFlushedToast: "WHOOSH! Flushed down the drain.",
    ownerSheetTitle: "🔑 Golden Plunger Controls",
    goldenKeyWarn: "Save your Private Owner Link! Never share it publicly — anyone with it can read secret notes and flush poos.",
    friendLinkLabel: "Friend Share Link (Post Everywhere!)",
    goldenLinkLabel: "Private Golden Plunger Link (Keep Secret!)",
    copyBtn: "Copy",
    copiedToast: "Copied to clipboard!",
    stallDoorLabel: "Stall Door Status",
    stallOpenStatus: "Open — Friends can drop poos",
    stallClosedStatus: "Locked — Submissions paused",
    lockStallBtn: "🔒 Lock Stall Door",
    openStallBtn: "🔓 Open Stall Door",
    emergencyPlungeBtn: "🪠 Emergency Plunge (Unlock Now)",
    emergencyPlungeHint: "Can't wait for the date/clog goal? Unseal all messages immediately.",
    emergencyPlungedToast: "PLUNGED! All toilet paper notes are now unlocked.",
    pinLoginTitle: "🔑 Owner Sign-In",
    pinLoginPrompt: "Enter your Recovery PIN (or paste your Golden Plunger Link in the address bar).",
    pinLoginBtn: "Unlock My Throne",
    pinSuccessToast: "Welcome back, Throne Owner!",
    deleteToiletBtn: "💥 Demolish Toilet",
    deleteToiletConfirm: "Permanently delete this toilet and every poo inside?",
    deletedToast: "Toilet demolished!",
    cardSavedToast: "Card PNG downloaded — ready for your Story!",
    notFoundTitle: "This toilet got flushed into the void!",
    notFoundSub: "Double-check the link, or install your own shiny throne.",
    backHomeCta: "🚽 Build a New Toilet",
    bowls: {
      classic: "Classic Porcelain",
      gold: "Billionaire Gold",
      bidet: "Tokyo Cyber Bidet",
      squat: "Street Squat",
      outhouse: "Rustic Outhouse",
    },
    toppers: {
      duck: "Rubber Duck",
      plunger: "Red Plunger",
      cactus: "Tiny Cactus",
      manga: "Manga Stack",
      candle: "Scented Candle",
      crown: "TP Crown",
    },
    backdrops: {
      subway: "Mint Tile",
      nightclub: "Neon Stall",
      washlet: "Cozy Hinoki",
      haunted: "Spooky Gas Station",
    },
    poos: {
      classic: "Classic Swirl",
      golden: "Golden VIP",
      spicy: "Spicy Flame",
      unicorn: "Unicorn Swirl",
      ninja: "Stealth Ninja",
      coffee: "Coffee Rocket",
      matcha: "Matcha Swirl",
      ghost: "Ghost Poop",
      brick: "Brick Loaf",
      taco: "3AM Taco",
    },
    garnishes: {
      none: "Plain",
      corn: "Corn",
      flag: "Tiny Flag",
      crown: "Crown",
      flies: "Flies",
      sparkles: "Sparkles",
    },
    unlockModes: {
      instant: { title: "⚡ Instant", desc: "Read poos right away" },
      clog: { title: "🪠 Clog Goal", desc: "Unlock after N poos" },
      date: { title: "⏳ Time-Lock", desc: "Countdown to a date" },
    },
    clogTiers: {
      clean: "✨ Sparkly Clean",
      fresh: "🫧 Freshly Used",
      funky: "🪰 Getting Funky",
      biohazard: "☣️ Biohazard Zone",
      clogged: "🚨 CLOGGED! CALL A PLUMBER",
    },
  },
  vi: {
    appName: "Đầy Bồn Cầu Đi!",
    tagline: "Chia sẻ bồn cầu của bạn để bạn bè vào thả cục kèm lời nhắn bí mật.",
    langName: "Tiếng Việt",
    langChanged: "Đã chuyển sang Tiếng Việt",
    chooseLang: "Chọn ngôn ngữ",
    close: "Đóng",
    sfxOn: "Bật tiếng",
    sfxOff: "Tắt tiếng",
    createTitle: "Lắp Đặt Bồn Cầu",
    freeBadge: "MIỄN PHÍ",
    autoExpiryHint: "Tự động xả sạch khỏi dữ liệu sau 30 ngày không hoạt động.",
    autoExpiryStatus: (dateText) => `Tự xóa nếu không hoạt động tới ${dateText} (có người ghé thăm hoặc thả cục sẽ gia hạn thêm 30 ngày).`,
    demoPooToast: "Bản xem thử thôi! Lắp bồn cầu riêng bên dưới để rủ bạn bè vào thả cục thật.",
    cancelBtn: "Hủy bỏ",
    confirmDeleteBtn: "Xác nhận xóa vĩnh viễn",
    ownerNameLabel: "Bồn cầu này của ai?",
    ownerNamePlaceholder: "VD: Long, Linh, Minh...",
    bowlLabel: "Kiểu Bồn Cầu",
    topperLabel: "Đồ Đặt Nắp Két",
    backdropLabel: "Không Gian WC",
    unlockModeLabel: "Khi nào được mở giấy đọc?",
    unlockDateLabel: "Ngày giờ mở khóa",
    clogGoalLabel: "Số cục cần để nghẹt bồn",
    pinLabel: "Mã PIN khôi phục (Tuỳ chọn)",
    pinPlaceholder: "4-16 ký tự để đăng nhập máy khác",
    pinHint: "Tạo xong bạn sẽ nhận ngay Link Chìa Khóa Vàng riêng tư.",
    installToiletCta: "🚽 Lắp Bồn Cầu Ngay!",
    installing: "Đang nối ống nước...",
    myToiletsTitle: "Bồn Cầu Của Bạn",
    toiletTitle: (name) => `Bồn cầu của ${name}`,
    pooCountLabel: (n) => `Đã có ${n} cục trong bồn`,
    dropPooCta: "💩 Thả Một Cục",
    makeMyOwnCta: "🚽 Tự Tạo Bồn Cầu",
    shareCta: "📤 Chép Link Rủ Bạn",
    storyCardCta: "🖼️ Ảnh Story 9:16",
    ownerControlsCta: "🔑 Quản Lý Bồn",
    imOwnerCta: "🔑 Tôi Là Chủ Bồn",
    previewVisitorCta: "👀 Xem Kiểu Khách",
    stallClosedBanner: "🔒 Cửa WC đã chốt trong — tạm ngưng nhận thêm cục.",
    emptyBowlPrompt: "Sạch bong kin kít! Hãy là người đầu tiên khai trương bồn cầu này.",
    pullFlushHint: "Gạt cần xả để hút cục dưới sàn bay ngược vào bồn & thả lại!",
    flushShort: "XẢ!",
    flushHandleCta: "🌀 Gạt Cần Xả & Thả Lại!",
    overflowBadge: (n) => `TRÀN ${n} RA SÀN!`,
    dragHint: "BẤM ĐỂ ĐỌC · KÉO ĐỂ ĐÀO",
    notesListCta: (n) => `📋 Danh Sách (${n})`,
    marqueeItems: [
      "ĐẦY BỒN CẦU ĐI!",
      "VẬT LÝ RƠI + SÓNG NƯỚC 2D",
      "KHÔNG GIỚI HẠN — TRÀN RỚT RA SÀN",
      "GẠT CẦN ĐỂ HÚT NGƯỢC VÀO BỒN",
    ],
    pageIndicator: (page, total) => `Đợt ${page} / ${total}`,
    clogCtaUnlocked: "🎉 Đã mở khóa! Bấm vào từng cục để rút giấy vệ sinh đọc.",
    clogCountdown: (remaining) => `🚽 Cần thêm ${remaining} cục nữa để nghẹt bồn & mở lời nhắn!`,
    dateCountdownTitle: "Ráng nhịn nha! Mở giấy sau:",
    days: "Ngày",
    hours: "Giờ",
    mins: "Phút",
    secs: "Giây",
    dropModalTitle: (name) => `Thả Cục Vào Bồn Của ${name}`,
    pickPooStep: "1. Chọn kiểu cục",
    garnishStep: "2. Topping thêm (Tuỳ chọn)",
    nicknameLabel: "Biệt danh của bạn",
    nicknamePlaceholder: "Tên bạn hoặc biệt danh lầy...",
    anonymousToggle: "Ẩn danh (Thánh Ỉa Bóng Đêm)",
    anonymousName: "Kẻ Ẩn Danh",
    secretNotice: "Chỉ chủ bồn cầu mới đọc được lời nhắn của bạn.",
    messageLabel: "Lời nhắn trên giấy vệ sinh",
    messagePlaceholder: "Cà khịa, chúc mừng, hay thú tội gì đó thật mặn mà...",
    dropSubmitCta: "💩 Thả Tủm Luôn!",
    dropping: "Đang thả...",
    dropSuccessToast: "TỦM! Cục của bạn đã hạ cánh an toàn.",
    tpLockedDateTitle: "⏳ Ráng nhịn! Chưa tới giờ mở giấy.",
    tpLockedClogTitle: (rem) => `🚽 Chưa đủ đô! Cần thêm ${rem} cục nữa mới mở.`,
    tpSecretTitle: (owner) => `🔒 Bí mật! Chỉ mình ${owner} mới được rút tờ giấy này.`,
    tpFromLabel: "Người thả",
    tpSaveCardCta: "📸 Lưu Ảnh Tờ Giấy",
    tpFlushCta: "🗑️ Xả Nước Cục Này",
    tpFlushedToast: "ÀO! Đã xả trôi ra biển lớn.",
    ownerSheetTitle: "🔑 Cây Thông Bồn Vàng",
    goldenKeyWarn: "Lưu kỹ Link Chủ Bồn! Đừng đăng công khai — ai có link này sẽ đọc được tin mật và xả nước được.",
    friendLinkLabel: "Link Rủ Bạn Bè (Đăng Story / Messenger)",
    goldenLinkLabel: "Link Chủ Bồn Bí Mật (Giữ Riêng!)",
    copyBtn: "Chép",
    copiedToast: "Đã chép vào bộ nhớ tạm!",
    stallDoorLabel: "Trạng Thái Cửa WC",
    stallOpenStatus: "Đang mở — Bạn bè vào thả thoải mái",
    stallClosedStatus: "Đã chốt cửa — Tạm dừng nhận cục",
    lockStallBtn: "🔒 Chốt Cửa WC",
    openStallBtn: "🔓 Mở Cửa WC",
    emergencyPlungeBtn: "🪠 Thông Bồn Khẩn Cấp (Mở Ngay)",
    emergencyPlungeHint: "Không nhịn nổi nữa? Mở khóa toàn bộ tờ giấy ngay lập tức.",
    emergencyPlungedToast: "BỤP! Đã mở khóa tất cả lời nhắn!",
    pinLoginTitle: "🔑 Đăng Nhập Chủ Bồn",
    pinLoginPrompt: "Nhập mã PIN khôi phục (hoặc mở bằng Link Chủ Bồn bí mật của bạn).",
    pinLoginBtn: "Mở Khóa Quyền Chủ",
    pinSuccessToast: "Chào mừng chủ bồn quay lại!",
    deleteToiletBtn: "💥 Đập Bỏ Bồn Cầu",
    deleteToiletConfirm: "Xóa vĩnh viễn bồn cầu này và toàn bộ lời nhắn bên trong?",
    deletedToast: "Đã đập bỏ bồn cầu!",
    cardSavedToast: "Đã tải ảnh PNG — đăng Story ngay thôi!",
    notFoundTitle: "Bồn cầu này đã bị xả trôi mất tiêu!",
    notFoundSub: "Kiểm tra lại đường dẫn, hoặc tự lắp một chiếc bồn mới toanh.",
    backHomeCta: "🚽 Lắp Bồn Cầu Mới",
    bowls: {
      classic: "Sứ Trắng Kinh Điển",
      gold: "Bồn Vàng Tỷ Phú",
      bidet: "Xịt Đít Tokyo",
      squat: "Bồn Xổm Huyền Thoại",
      outhouse: "Nhà Xí Gỗ Quê",
    },
    toppers: {
      duck: "Vịt Vàng",
      plunger: "Cây Thông Bồn",
      cactus: "Xương Rồng",
      manga: "Truyện & ĐT",
      candle: "Nến Thơm",
      crown: "Vương Miện Giấy",
    },
    backdrops: {
      subway: "Gạch Bạc Hà",
      nightclub: "Bar Đèn Neon",
      washlet: "Gỗ Hinoki Ấm",
      haunted: "WC Trạm Xăng Ma",
    },
    poos: {
      classic: "Xoắn Huyền Thoại",
      golden: "Cục Vàng VIP",
      spicy: "Siêu Cay Phun Lửa",
      unicorn: "Kem Cầu Vồng",
      ninja: "Ninja Ẩn Thân",
      coffee: "Tên Lửa Cà Phê",
      matcha: "Matcha Đá Xay",
      ghost: "Cục Ma Vô Hình",
      brick: "Gạch Táo Bón",
      taco: "Bún Đậu 3H Sáng",
    },
    garnishes: {
      none: "Nguyên bản",
      corn: "Hạt Bắp",
      flag: "Cờ Nhỏ",
      crown: "Vương Miện",
      flies: "Ruồi Vo Ve",
      sparkles: "Lấp Lánh",
    },
    unlockModes: {
      instant: { title: "⚡ Đọc Luôn", desc: "Thả là đọc được ngay" },
      clog: { title: "🪠 Đủ Số Cục", desc: "Đủ N cục mới mở" },
      date: { title: "⏳ Hẹn Giờ", desc: "Đếm ngược tới ngày mở" },
    },
    clogTiers: {
      clean: "✨ Sạch Bong Kin Kít",
      fresh: "🫧 Mới Khai Trương",
      funky: "🪰 Bắt Đầu Có Mùi",
      biohazard: "☣️ Vùng Nguy Hiểm Sinh Học",
      clogged: "🚨 NGHẸT BỒN! GỌI THỢ GẤP",
    },
  },
};
