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
  onePerIpHint: string;
  googleSignInCta: string;
  signInToBuildTitle: string;
  signInToBuildDesc: string;
  signOutBtn: string;
  signedOutToast: string;
  returnOwnerBtn: string;
  ownerSignInGooglePrompt: string;
  webViewWarn: string;
  authErrorToast: string;
  activeToiletBannerTitle: string;
  activeToiletOpenCta: string;
  existingToiletCta: string;
  ipLimitError: string;
  deviceAutoUnlockBtn: string;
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
  loadingToilet: string;
  errorGeneric: string;
  deviceNotRecognizedError: string;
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
  dropTabPoos: string;
  dropTabWholesome: string;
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
  copyManualHint: string;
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
    sfxOn: "Audio On",
    sfxOff: "Muted",
    createTitle: "Build Your Throne",
    freeBadge: "FREE",
    autoExpiryHint: "Auto-flushes from database after 30 days of inactivity.",
    onePerIpHint: "Limit: 1 active toilet per Google account (delete anytime to make a new one).",
    googleSignInCta: "Continue with Google",
    signInToBuildTitle: "Sign in to Build Your Throne",
    signInToBuildDesc: "1 Google account = 1 personal toilet you can open on any phone or laptop (zero passwords to remember!). Friends dropping poos never need to sign in.",
    signOutBtn: "Sign Out",
    signedOutToast: "Signed out!",
    returnOwnerBtn: "👑 Return to Owner View",
    ownerSignInGooglePrompt: "Sign in with the Google account that owns this toilet to read secret notes and manage controls.",
    webViewWarn: "In-app browser detected (Messenger / Zalo / Instagram). Google Sign-In needs Chrome or Safari — tap '⋯' → Open in Browser, or copy link:",
    authErrorToast: "Google sign-in was cancelled or expired. Please try again!",
    activeToiletBannerTitle: "Your Active Toilet",
    activeToiletOpenCta: "🚽 Open My Toilet →",
    existingToiletCta: "🚽 Open My Existing Toilet →",
    ipLimitError: "Only 1 active toilet is allowed per IP address. Delete your old toilet (or switch off shared Wi-Fi) to build a new one.",
    deviceAutoUnlockBtn: "📱 Auto-Unlock on This Device",
    autoExpiryStatus: (dateText) => `Auto-flushes if inactive until ${dateText} (visiting or dropping resets the 30-day timer).`,
    demoPooToast: "Demo preview! Install your own toilet below to collect real friend notes.",
    cancelBtn: "Cancel",
    confirmDeleteBtn: "Yes, Delete Forever",
    ownerNameLabel: "Whose toilet is this?",
    ownerNamePlaceholder: "e.g. Long, An, Dave...",
    bowlLabel: "Toilet Bowl",
    topperLabel: "Tank Topper",
    backdropLabel: "Bathroom Vibe",
    unlockModeLabel: "When can messages be read?",
    unlockDateLabel: "Unlock Date & Time",
    clogGoalLabel: "Poos needed to unclog",
    pinLabel: "Recovery PIN (Optional)",
    pinPlaceholder: "6-16 chars (optional)",
    pinHint: "This device auto-logs you in without a password! Set a PIN or save your Golden Link for other devices.",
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
    dragHint: "TAP TO READ · DRAG TO TOSS",
    notesListCta: (n) => `📋 All Notes (${n})`,
    loadingToilet: "🚽 LOADING PLUMBING...",
    errorGeneric: "Something went wrong. Please try again!",
    deviceNotRecognizedError: "This device is not linked to this toilet.",
    pageIndicator: (page, total) => `Batch ${page} / ${total}`,
    clogCtaUnlocked: "🎉 Unclogged! Tap any poo to unroll the toilet paper.",
    clogCountdown: (remaining) => `🚽 Needs ${remaining} more ${remaining === 1 ? "poo" : "poos"} to unclog & reveal notes!`,
    dateCountdownTitle: "Hold it in! Notes unlock in:",
    days: "Days",
    hours: "Hrs",
    mins: "Min",
    secs: "Sec",
    dropModalTitle: (name) => `Drop Something on ${name}'s Toilet`,
    pickPooStep: "1. Pick your Drop",
    dropTabPoos: "💩 Poos",
    dropTabWholesome: "🌸 Wholesome",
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
    goldenKeyWarn: "Shown ONCE right after creation! Save your Private Owner Link now if you want to log in on another device — never share it publicly.",
    friendLinkLabel: "Friend Share Link (Post Everywhere!)",
    goldenLinkLabel: "Private Golden Plunger Link (Keep Secret!)",
    copyBtn: "Copy",
    copiedToast: "Copied to clipboard!",
    copyManualHint: "Clipboard blocked — select and copy directly from the box.",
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
      crystal: "Crystal Ice",
      gaming: "RGB Gaming",
      sakura_bowl: "Sakura Ceramic",
      lava: "Volcanic Lava",
      delft: "Ming / Delft Blue",
      marble: "Marble Kintsugi",
      steampunk: "Victorian Brass",
      terrazzo: "Pastel Terrazzo",
    },
    toppers: {
      duck: "Rubber Duck",
      plunger: "Red Plunger",
      cactus: "Tiny Cactus",
      manga: "Manga Stack",
      candle: "Scented Candle",
      crown: "TP Crown",
      cat: "Sleepy Cat",
      bonsai: "Zen Bonsai",
      trophy: "Gold Trophy",
      fishbowl: "Goldfish Bowl",
      ramen: "Steaming Ramen",
      turntable: "Lo-Fi Turntable",
      maneki: "Lucky Cat",
      terrarium: "Glass Terrarium",
    },
    backdrops: {
      subway: "Mint Tile",
      nightclub: "Neon Stall",
      washlet: "Cozy Hinoki",
      haunted: "Spooky Gas Station",
      vaporwave: "Vaporwave Sunset",
      checker: "Retro Checker",
      palace: "Versailles Palace",
      greenhouse: "Botanical Spa",
      arcade: "90s Pixel Arcade",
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
      galaxy: "Galaxy Swirl",
      boba: "Boba Milk Tea",
      icecream: "Melted Sundae",
      king: "Royal Turd",
      ramen_poo: "Spicy Ramen",
      cyber_poo: "Glitch Holo",
      croissant: "Croissant",
      sushi: "Salmon Nigiri",
      rose: "Red Rose",
      sakura: "Sakura Bloom",
      sunflower: "Sunflower",
      soap: "Bubble Soap",
      ducky: "Mini Ducky",
      heart: "Love Heart",
      origami: "Paper Crane",
      bathbomb: "Fizzy Bath Bomb",
      matcha_latte: "Iced Matcha",
      clover: "Lucky Clover",
    },
    garnishes: {
      none: "Plain",
      corn: "Corn",
      flag: "Tiny Flag",
      crown: "Crown",
      flies: "Flies",
      sparkles: "Sparkles",
      halo: "Angel Halo",
      bow: "Cute Bow",
      sunglasses: "Cool Shades",
      cherry: "Cherry",
      sprout: "Sprout",
      ribbon: "Gift Ribbon",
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
    sfxOn: "Bật âm thanh",
    sfxOff: "Đã tắt tiếng",
    createTitle: "Lắp Đặt Bồn Cầu",
    freeBadge: "MIỄN PHÍ",
    autoExpiryHint: "Tự động xóa sạch sau 30 ngày không có ai ghé thăm.",
    onePerIpHint: "Mỗi tài khoản Google tạo tối đa 1 bồn cầu (xóa bồn cũ bất kỳ lúc nào để tạo mới).",
    googleSignInCta: "Đăng nhập bằng Google",
    signInToBuildTitle: "Đăng nhập để lắp bồn cầu",
    signInToBuildDesc: "Mỗi tài khoản Google tạo 1 bồn cầu riêng — mở đọc trên điện thoại hay máy tính đều được, không sợ quên mật khẩu! Bạn bè vào thả cục vẫn không cần đăng nhập.",
    signOutBtn: "Đăng xuất",
    signedOutToast: "Đã đăng xuất!",
    returnOwnerBtn: "👑 Quay Lại Chế Độ Chủ Bồn",
    ownerSignInGooglePrompt: "Đăng nhập bằng tài khoản Google đã tạo bồn cầu này để đọc lời nhắn bí mật và quản lý bồn.",
    webViewWarn: "Bạn đang mở trong Messenger / Zalo / Instagram. Google chặn đăng nhập trong đây — hãy bấm '⋯' → Mở bằng trình duyệt (Chrome/Safari), hoặc copy link:",
    authErrorToast: "Đăng nhập Google bị hủy hoặc hết hạn. Vui lòng thử lại nhé!",
    activeToiletBannerTitle: "Bồn Cầu Của Bạn",
    activeToiletOpenCta: "🚽 Vào Bồn Cầu Của Tôi →",
    existingToiletCta: "🚽 Mở Bồn Cầu Đang Có →",
    ipLimitError: "Mỗi địa chỉ IP chỉ được tạo 1 bồn cầu. Hãy xóa bồn cũ (hoặc đổi sang 4G nếu dùng chung Wi-Fi) để tạo bồn mới.",
    deviceAutoUnlockBtn: "📱 Tự Mở Khóa Trên Máy Này",
    autoExpiryStatus: (dateText) => `Tự xóa nếu không hoạt động tới ${dateText} (có người ghé thăm hoặc thả cục sẽ gia hạn thêm 30 ngày).`,
    demoPooToast: "Bản xem thử thôi! Lắp bồn cầu riêng bên dưới để rủ bạn bè vào thả cục thật.",
    cancelBtn: "Hủy bỏ",
    confirmDeleteBtn: "Xác nhận xóa vĩnh viễn",
    ownerNameLabel: "Bồn cầu này của ai?",
    ownerNamePlaceholder: "VD: Long, An, Minh...",
    bowlLabel: "Kiểu Bồn Cầu",
    topperLabel: "Đồ Đặt Nắp Két",
    backdropLabel: "Không Gian WC",
    unlockModeLabel: "Khi nào được mở giấy đọc?",
    unlockDateLabel: "Ngày giờ mở khóa",
    clogGoalLabel: "Số cục cần để nghẹt bồn",
    pinLabel: "Mã PIN khôi phục (Tuỳ chọn)",
    pinPlaceholder: "6-16 ký tự để đăng nhập máy khác",
    pinHint: "Thiết bị này tự động đăng nhập không cần mật khẩu! Đặt PIN hoặc lưu Link Vàng để mở trên máy khác.",
    installToiletCta: "🚽 Lắp Bồn Cầu Ngay!",
    installing: "Đang nối ống nước...",
    myToiletsTitle: "Bồn Cầu Của Bạn",
    toiletTitle: (name) => `Bồn cầu của ${name}`,
    pooCountLabel: (n) => `Đã có ${n} cục trong bồn`,
    dropPooCta: "💩 Thả Một Cục",
    makeMyOwnCta: "🚽 Tự Tạo Bồn Cầu",
    shareCta: "📤 Copy Link Rủ Bạn",
    storyCardCta: "🖼️ Ảnh Story 9:16",
    ownerControlsCta: "🔑 Quản Lý Bồn Cầu",
    imOwnerCta: "🔑 Tôi Là Chủ Bồn",
    previewVisitorCta: "👀 Xem Kiểu Khách",
    stallClosedBanner: "🔒 Chủ bồn đã khóa cửa — tạm ngưng nhận thả mới.",
    emptyBowlPrompt: "Sạch bong kin kít! Hãy là người đầu tiên khai trương bồn cầu này.",
    pullFlushHint: "Gạt cần xả để hút cục dưới sàn bay ngược vào bồn & thả lại!",
    flushShort: "XẢ!",
    flushHandleCta: "🌀 Xả Nước & Thả Lại!",
    overflowBadge: (n) => `TRÀN ${n} RA SÀN!`,
    dragHint: "BẤM ĐỂ ĐỌC · KÉO ĐỂ QUĂNG POOP",
    notesListCta: (n) => `📋 Danh Sách (${n})`,
    loadingToilet: "🚽 ĐANG NỐI ỐNG NƯỚC...",
    errorGeneric: "Có lỗi xảy ra, vui lòng thử lại nhé!",
    deviceNotRecognizedError: "Thiết bị này chưa được liên kết với bồn cầu này.",
    pageIndicator: (page, total) => `Đợt ${page} / ${total}`,
    clogCtaUnlocked: "🎉 Đã mở khóa! Bấm vào từng cục để rút giấy vệ sinh đọc.",
    clogCountdown: (remaining) => `🚽 Cần thêm ${remaining} cục nữa để nghẹt bồn & mở lời nhắn!`,
    dateCountdownTitle: "Ráng nhịn nha! Mở giấy sau:",
    days: "Ngày",
    hours: "Giờ",
    mins: "Phút",
    secs: "Giây",
    dropModalTitle: (name) => `Thả Quà Vào Bồn Của ${name}`,
    pickPooStep: "1. Chọn vật phẩm thả",
    dropTabPoos: "💩 Cục Poop",
    dropTabWholesome: "🌸 Dễ Thương",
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
    tpSaveCardCta: "📸 Lưu Ảnh Lời Nhắn",
    tpFlushCta: "🗑️ Xả Bỏ Cục Này",
    tpFlushedToast: "ÀO! Đã xả trôi ra biển lớn.",
    ownerSheetTitle: "🔑 Cài Đặt Chủ Bồn",
    goldenKeyWarn: "Link này chỉ hiện 1 lần ngay sau khi tạo! Hãy lưu lại nếu muốn đăng nhập trên máy khác — tuyệt đối không chia sẻ công khai.",
    friendLinkLabel: "Link Rủ Bạn Bè (Đăng Story / Messenger)",
    goldenLinkLabel: "Link Chủ Bồn Bí Mật (Giữ Riêng!)",
    copyBtn: "Sao chép",
    copiedToast: "Đã sao chép!",
    copyManualHint: "Trình duyệt chặn tự động sao chép — hãy bôi đen và copy trực tiếp trong ô.",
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
    pinLoginBtn: "Xác Nhận Chủ Bồn",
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
      crystal: "Pha Lê Băng",
      gaming: "Gaming RGB",
      sakura_bowl: "Gốm Hoa Anh Đào",
      lava: "Núi Lửa Dung Nham",
      delft: "Gốm Sứ Lam Cổ",
      marble: "Đá Cẩm Thạch Vàng",
      steampunk: "Đồng Thau Cổ Điển",
      terrazzo: "Đá Mài Terrazzo",
    },
    toppers: {
      duck: "Vịt Vàng",
      plunger: "Cây Thông Bồn",
      cactus: "Xương Rồng",
      manga: "Chồng Truyện",
      candle: "Nến Thơm",
      crown: "Vương Miện Giấy",
      cat: "Mèo Lười Ngủ",
      bonsai: "Bonsai Thiền",
      trophy: "Cúp Vàng",
      fishbowl: "Bể Cá Vàng",
      ramen: "Tô Mì Ramen",
      turntable: "Đĩa Than Lo-Fi",
      maneki: "Mèo Thần Tài",
      terrarium: "Bình Rêu Tiểu Cảnh",
    },
    backdrops: {
      subway: "Gạch Bạc Hà",
      nightclub: "Bar Đèn Neon",
      washlet: "Phòng Tắm Gỗ Ấm",
      haunted: "WC Trạm Xăng Ma",
      vaporwave: "Hoàng Hôn Retro",
      checker: "Caro Retro",
      palace: "Cung Điện Vàng",
      greenhouse: "Vườn Nhiệt Đới",
      arcade: "Tiệm Game 90s",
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
      galaxy: "Cục Ngân Hà",
      boba: "Trà Sữa Trân Châu",
      icecream: "Kem Tan Chảy",
      king: "Vua Poop Hoàng Gia",
      ramen_poo: "Xoắn Mì Cay",
      cyber_poo: "Cục Lỗi Cyber",
      croissant: "Bánh Sừng Bò",
      sushi: "Sushi Cá Hồi",
      rose: "Hoa Hồng Đỏ",
      sakura: "Hoa Anh Đào",
      sunflower: "Hoa Hướng Dương",
      soap: "Xà Phòng Bọt",
      ducky: "Vịt Nhỏ Xinh",
      heart: "Trái Tim Yêu",
      origami: "Hạc Giấy",
      bathbomb: "Bom Bọt Vũ Trụ",
      matcha_latte: "Ly Matcha Đá",
      clover: "Cỏ Bốn Lá",
    },
    garnishes: {
      none: "Nguyên bản",
      corn: "Hạt Bắp",
      flag: "Cờ Nhỏ",
      crown: "Vương Miện",
      flies: "Ruồi Vo Ve",
      sparkles: "Lấp Lánh",
      halo: "Vòng Thiên Thần",
      bow: "Nơ Xinh",
      sunglasses: "Kính Râm Ngầu",
      cherry: "Trái Cherry",
      sprout: "Mầm Xanh",
      ribbon: "Ruy Băng Quà",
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
      biohazard: "☣️ Báo Động Mùi Nặng",
      clogged: "🚨 NGHẸT BỒN! GỌI THỢ GẤP",
    },
  },
};
