# 🧹 Kế Hoạch Refactor Toàn Diện — KafiStockMobile

> **Mục tiêu:** Đưa codebase về chuẩn senior dev — sạch, nhất quán, không hardcode, không dead code, file kích thước hợp lý, dễ maintain.
> **Phạm vi:** Toàn bộ `src/`. Không thay đổi tính năng người dùng cuối, chỉ tái cấu trúc nội bộ.
> **Tiền điều kiện sau mỗi phase:** `npx tsc --noEmit` → 0 lỗi.

---

## 📊 Tổng quan vấn đề phát hiện

| # | Loại | Mức độ | Số lượng |
|---|---|---|---|
| 1 | `console.log/error/warn` không guard `__DEV__` (rò rỉ production) | 🔴 Cao | ~25 chỗ |
| 2 | Dead code: screens không được sử dụng | 🔴 Cao | 4 file (~1100 dòng) |
| 3 | Dead code: hàm/export không dùng | 🟠 Trung | ~6 chỗ |
| 4 | Hardcode hex color trong components | 🟠 Trung | ~80 chỗ |
| 5 | Trùng lặp design tokens (`Colors`, `Semantic`, `Stock`, `darkColors`) | 🟠 Trung | 1 file |
| 6 | File quá lớn (>300 dòng cần xem xét tách) | 🟡 Thấp | 8 file |
| 7 | Re-export object trong `default export` constants | 🟡 Thấp | 6 file |
| 8 | `dependency` đáng ngờ / thừa (`@types/react-native`) | 🟡 Thấp | 1–2 packages |
| 9 | Logic lặp (avatar gradient, `borderColor: '#a855f740'`, etc.) | 🟡 Thấp | ~10 chỗ |
| 10 | Vi phạm rule dự án: `SafeAreaView` trong tab descendant (Stack screens) | 🟢 Lưu ý | cần kiểm tra |

---

## 🎯 PHASE 1 — Loại bỏ Dead Code

### 1.1 Xóa hoàn toàn 4 screens không dùng
Đã xác minh không được import ở bất kỳ đâu (chỉ có trong `screens/index.ts`):
- [HomeScreen.tsx](src/screens/HomeScreen.tsx) — 275 dòng (sub-tab variant cũ, đã thay bằng 4-tab navigator)
- [ProfileScreen.tsx](src/screens/ProfileScreen.tsx) — placeholder, đã có `UserProfileScreen`
- [SettingsScreen.tsx](src/screens/SettingsScreen.tsx) — placeholder
- [NewsScreen.tsx](src/screens/NewsScreen.tsx) — không có route, navigation chỉ vào `NewsDetail`

**Hành động:**
- Xóa 4 file `.tsx` trên.
- Xoá export tương ứng khỏi [screens/index.ts](src/screens/index.ts).
- Re-verify TS.

### 1.2 Loại bỏ method/export trùng lặp
- `HeatmapService.getColorHex()` ở [heatmapService.ts](src/services/heatmapService.ts) (lines 84–95) **trùng** `getCellColor()` trong [heatmapColors.ts](src/components/modules/heatmap/heatmapColors.ts). Không nơi nào gọi `getColorHex` → **xóa**.
- Constants `Colors` (light/dark theme cũ) trong [colors.ts](src/constants/colors.ts) (lines 100–190) đã được thay bằng `darkColors`/`lightColors` ở [appTheme.ts](src/constants/appTheme.ts). Không nơi nào import → **xóa toàn bộ block `Colors`** + `export default Colors`.
- `Semantic.success`, `Semantic.danger`, `Semantic.warning`, `Semantic.ceiling`, `Semantic.floor`, `Semantic.reference` **trùng** `Stock.increase/decrease/...`. Giữ `Semantic` cho UI semantic (success/danger/warning/info), **bỏ** 3 trường stock-specific (ceiling/floor/reference) — chuyển caller sang `Stock.*`.

### 1.3 Loại bỏ `console.log` không guard
File [api.ts](src/services/api.ts) còn các `console.log` / `console.error` không guard `__DEV__`:
- Line 43, 157–158 (response status/content-type debug)
- Line 236–237 (API request failed)
- File [heatmapService.ts](src/services/heatmapService.ts) — không có
- File [marketDataService.ts](src/services/marketDataService.ts) lines 78, 201, 204, 215, 218, 390, 401, 448, 475, 485 — wrap tất cả error log trong `if (__DEV__)` (giữ logic không đổi)
- File [ohlcvService.ts](src/services/ohlcvService.ts) lines 132, 138, 144 — guard
- File [pushNotificationService.ts](src/services/pushNotificationService.ts) lines 49, 74, 104, 108 — guard
- File [authService.ts](src/services/authService.ts) lines 88, 144, 164, 184 — guard
- File [symbolService.ts](src/services/symbolService.ts) lines 54, 93 — guard
- File [nativeNotificationService.ts](src/services/nativeNotificationService.ts) lines 24, 37, 50 — guard
- File [HeatmapModule.tsx](src/components/modules/HeatmapModule.tsx) line 111, [AIScreen.tsx](src/screens/AIScreen.tsx) lines 104, 128, 153, 226 — guard
- File [ModuleContext.tsx](src/context/ModuleContext.tsx) lines 159, 168, 184 — guard
- File [AddTickerModal.tsx](src/components/modals/AddTickerModal.tsx) line 80, [AIChatHistoryScreen.tsx](src/screens/AIChatHistoryScreen.tsx) lines 52, 68 — guard

**Quy ước thống nhất:** mọi `console.*` đều phải bọc `if (__DEV__) { ... }`, kể cả `console.error`, để zero log production.

### 1.4 Dọn folder `obj/` ở workspace root
Folder `obj/` không phải standard RN/Expo. Kiểm tra & xóa nếu chỉ là leftover IDE/MSBuild.

---

## 🎨 PHASE 2 — Thống Nhất Design Tokens (loại bỏ hardcode)

### 2.1 Bổ sung token mới
Thêm vào [appTheme.ts](src/constants/appTheme.ts) hoặc [colors.ts](src/constants/colors.ts):

```ts
// Brand gradient pairs (đang hardcode khắp nơi)
export const Gradients = {
  primaryTeal:    [Primary[600], '#14b8a6'] as const,  // login/home/forgot/watchlist CTA
  dangerDeep:     [Semantic.danger, '#dc2626'] as const, // AI/logout buttons
  accentPink:     [Accent[500], '#ec4899'] as const,    // dashboard/chat
  cyanTeal:       [Stock.floor, '#14b8a6'] as const,    // group hub
  advisorGreen:   [Brand.advisor, '#2ab84d'] as const,  // analysis modules
  disabledDark:   ['#333333', '#444444'] as const,      // disabled buttons
};

// Avatar gradient palette (gộp ChatConversationScreen + groupHub/utils.ts)
export const AvatarGradients = [
  ['#7c3aed', '#a855f7'],
  ['#db2777', '#ec4899'],
  ['#dc2626', '#f87171'],
  ['#d97706', '#fbbf24'],
  ['#059669', '#34d399'],
  ['#0891b2', '#22d3ee'],
  ['#2563eb', '#60a5fa'],
] as const;
```

### 2.2 Thay thế hardcode → token
Áp dụng cho các file:
- [MainNavigator.tsx](src/navigation/MainNavigator.tsx) lines 71, 86, 161, 164, 169, 249, 415
- [ForgotPasswordModal.tsx](src/components/auth/ForgotPasswordModal.tsx) lines 132, 213
- [LogoutConfirmDialog.tsx](src/components/ui/LogoutConfirmDialog.tsx) line 164
- [CreateWatchlistModal.tsx](src/components/modals/CreateWatchlistModal.tsx) line 143
- [AddTickerModal.tsx](src/components/modals/AddTickerModal.tsx) line 138
- [HomeScreen.tsx](src/screens/HomeScreen.tsx) (sẽ xóa ở Phase 1)
- [LoginScreen.tsx](src/screens/LoginScreen.tsx) lines 175, 430
- [DashboardScreen.tsx](src/screens/DashboardScreen.tsx) lines 284, 438, 440
- [GroupHubScreen.tsx](src/screens/GroupHubScreen.tsx) lines 245, 254, 267, 275
- [AIScreen.tsx](src/screens/AIScreen.tsx) lines 280, 312, 338, 340, 404
- [ChatConversationScreen.tsx](src/screens/ChatConversationScreen.tsx) lines 40, 74, 85, 98, 133, 328, 344, 395, 486, 491, 496
- [AIChatHistoryScreen.tsx](src/screens/AIChatHistoryScreen.tsx) lines 117, 126, 140
- [AddModuleScreen.tsx](src/screens/AddModuleScreen.tsx) lines 150, 172
- [NewsDetailScreen.tsx](src/screens/NewsDetailScreen.tsx) lines 166, 171, 265, 270
- [WelcomeCard.tsx](src/components/ai/WelcomeCard.tsx), [TypingIndicator.tsx](src/components/ai/TypingIndicator.tsx), [MessageBubble.tsx](src/components/ai/MessageBubble.tsx), [RenderHtml.tsx](src/components/ai/RenderHtml.tsx) (color `#fca5a5`, `#f87171`, `#ef444433`, `#fff` → token)
- [FAAdvisorModule.tsx](src/components/modules/FAAdvisorModule.tsx) line 32 (`#1f1f1f`)
- [groupHub/utils.ts](src/components/groupHub/utils.ts) — xoá `getAvatarGradient` local, dùng `AvatarGradients` từ constants

**Nguyên tắc:** Mọi `'#xxxxxx'` ngoài `constants/` đều cần thay bằng token. Ngoại lệ duy nhất: `'#fff'` / `'#000'` đơn lẻ trong icon strokeColor SVG khi là pure neutral (vẫn nên dùng `Neutral.white`/`Neutral.black`).

### 2.3 Thay `style={{ backgroundColor: '#0d0d0d' }}` cuối cùng
[navigation/index.tsx](src/navigation/index.tsx) line 39–40 — dùng `darkColors.bgScreen` + `Primary[600]`.

---

## 🧩 PHASE 3 — Tách File Lớn (sau khi đã xoá dead screens)

| File | Hiện tại | Đề xuất |
|---|---|---|
| [VNStockChartModule.tsx](src/components/modules/VNStockChartModule.tsx) | 590 | Tách: `useStockChart` hook + `ChartHeader`, `ChartTimeframePicker`, `ChartCanvas` sub-components |
| [marketDataService.ts](src/services/marketDataService.ts) | 572 | Tách: `marketDataConnection.ts` (SignalR setup) + `marketDataSubscriptions.ts` (subscribe APIs) + `ohlcvSubscriptions.ts` + `tradeSubscriptions.ts`. Singleton `marketDataService` orchestrator |
| [RegisterScreen.tsx](src/screens/RegisterScreen.tsx) | 530 | Đã refactor, OK ở mức ~485, có thể giảm nữa nếu tách `RegisterFormFields` |
| [ChatConversationScreen.tsx](src/screens/ChatConversationScreen.tsx) | 471 | Tách: `useChatConversation` hook + `ChatMessageBubble`, `ChatHeader`, `ChatComposer` sub-components, `useAvatarColor` hook |
| [StockDetailScreen.tsx](src/screens/StockDetailScreen.tsx) | 446 | Tách: `useStockDetail` hook + `StockPriceHeader`, `StockTabBar`, `StockOverviewTab`, `StockChartTab` sub-components |
| [NewsModule.tsx](src/components/modules/NewsModule.tsx) | 438 | Tách: `useNewsList` hook + `NewsItemCard` (memoized) sub-component |
| [DashboardScreen.tsx](src/screens/DashboardScreen.tsx) | 430 | Tách: `useWorkspaceModal` hook + `WorkspaceSwitcherModal`, `DashboardHeader` sub-components |
| [ModuleContext.tsx](src/context/ModuleContext.tsx) | 415 | Tách: `moduleStorage.ts` (AsyncStorage IO) + `useModuleSync` hook + giữ Context provider mỏng |
| [MainNavigator.tsx](src/navigation/MainNavigator.tsx) | 406 | Tách: `tabIcons.tsx` (5 SVG icons + gradient defs) + `CustomTabBar.tsx` + giữ Navigator mỏng |
| [WatchlistContext.tsx](src/context/WatchlistContext.tsx) | 309 | Tách: `useWatchlistApi` hook chứa logic CRUD; provider chỉ wire context |
| [OrderMatchingModule.tsx](src/components/modules/OrderMatchingModule.tsx) | 300 | Tách `OrderRow` memoized + format helpers ra util |

---

## 🧱 PHASE 4 — Cleanup Cấu Trúc & Quy Ước

### 4.1 Default-export → Named-export ở constants
Theo workspace rule "Named exports — all `src/` components, hooks, utilities, services":

| File | Hiện tại | Sửa thành |
|---|---|---|
| [constants/spacing.ts](src/constants/spacing.ts) | `export default Spacing` | bỏ default, giữ `export const Spacing` |
| [constants/borderRadius.ts](src/constants/borderRadius.ts) | tương tự | tương tự |
| [constants/shadows.ts](src/constants/shadows.ts) | tương tự | tương tự |
| [constants/animations.ts](src/constants/animations.ts) | `export default { ... }` | gộp vào named exports |
| [constants/components.ts](src/constants/components.ts) | tương tự | tương tự |
| [constants/Fonts.ts](src/constants/Fonts.ts) | tương tự | tương tự |
| [constants/colors.ts](src/constants/colors.ts) | sẽ xoá `export default Colors` ở Phase 1 | đã xử lý |

> **Services giữ nguyên** `export default new XxxService()` — đã được tham chiếu khắp nơi, là singleton convention chấp nhận được; rule áp dụng cho components/hooks/utils chứ không cho instance singleton.

### 4.2 Đổi tên file không nhất quán
- [constants/Fonts.ts](src/constants/Fonts.ts) → `fonts.ts` (camelCase nhất quán với `colors.ts`, `spacing.ts`)

### 4.3 Sửa block import order theo workspace rule
Một số file (đặc biệt screens cũ) thứ tự import lộn xộn (third-party trộn lẫn `@/`). Áp dụng:
1. React/RN core
2. Expo packages
3. Third-party
4. `@/contexts` → `@/hooks` → `@/services` → `@/components` → `@/constants` → `@/utils`
5. `import type` cuối cùng

### 4.4 Bỏ devDependency thừa
- `@types/react-native` (RN ≥ 0.71 ship types riêng) — kiểm tra rồi remove khỏi `package.json`.

### 4.5 Verify rule dự án
Quét lại các vi phạm tiềm ẩn:
- `SafeAreaView` chỉ được phép trong **Stack screens** (top-level), KHÔNG phép trong tab descendants. Các Stack screens hiện tại (`AddModuleScreen`, `NewsDetailScreen`, `NotificationScreen`, `PolicyScreen`, `StockDetailScreen`, `UserProfileScreen`) — OK vì đều push từ Stack chứ không nằm trong Tab.
- `KeyboardAvoidingView behavior='height'` trên Android: kiểm tra [DashboardScreen.tsx](src/screens/DashboardScreen.tsx) line 343 (`behavior={Platform.OS === 'ios' ? 'padding' : undefined}`) — OK.

---

## 🧪 PHASE 5 — Final QA

1. `npx tsc --noEmit` → **0 lỗi**.
2. `npm run lint` → **0 warning** (sửa nếu phát sinh).
3. Smoke test thủ công 4 tab chính + auth flow.
4. `git status` → review tổng thể, không có file rác.

---

## 📦 Đề Xuất Commits (Conventional Commits)

| Phase | Commit message |
|---|---|
| 1.1 | `chore(cleanup): remove unused HomeScreen, ProfileScreen, SettingsScreen, NewsScreen` |
| 1.2 | `refactor(market-data): remove duplicate getColorHex in heatmapService` |
| 1.2 | `refactor(design): remove dead Colors theme object, dedup Semantic stock colors` |
| 1.3 | `chore(api): guard all console.log/error with __DEV__` |
| 1.4 | `chore(cleanup): remove obj/ folder` |
| 2.1 | `feat(design): add Gradients & AvatarGradients design tokens` |
| 2.2 | `refactor(design): replace hardcoded hex with design tokens` |
| 3.x | `refactor(<scope>): split <FileName> into hooks + sub-components` (mỗi file 1 commit) |
| 4.1 | `refactor(constants): convert default exports to named exports` |
| 4.2 | `chore(constants): rename Fonts.ts to fonts.ts` |
| 4.4 | `chore(deps): remove deprecated @types/react-native` |

---

## ⏱ Thứ Tự Thực Hiện

```
Phase 1 (dead code) → Phase 2 (tokens) → Phase 3 (split files) → Phase 4 (cleanup) → Phase 5 (QA)
```

Lý do: xoá dead code trước để giảm bề mặt cần refactor, rồi token hoá để các bước split file phía sau dùng token mới luôn.

---

## ✅ Definition of Done

- [ ] 0 TypeScript error sau mỗi phase
- [ ] 0 file `.tsx`/`.ts` >300 dòng còn nguyên (ngoại trừ orchestrator screen có lý do chính đáng)
- [ ] 0 hex color hardcode ngoài `src/constants/`
- [ ] 0 `console.*` không có `if (__DEV__)` (trừ tệp ban đầu chấp nhận)
- [ ] 0 export không được tham chiếu ở bất kỳ đâu
- [ ] Tất cả `import` theo đúng thứ tự workspace rule
- [ ] Mọi `class`/`StyleSheet`/token tuân theo design system

---

## 📋 BỔ SUNG SAU LẦN QUÉT THỨ HAI (deep verification scan)

> Các vấn đề phát sinh được phát hiện sau lần quét sâu thứ hai. **Các mục dưới đây có ưu tiên thực thi cùng phase đã nêu ở trên**.

### 🆕 1.5 — Loại bỏ npm dependencies không sử dụng

Đã `grep_search` trên `src/**/*.{ts,tsx}` → 0 import:
- `@expo/vector-icons` ^15.0.3 — app dùng SVG riêng (`react-native-svg`), không dùng vector-icons.
- `expo-auth-session` ~7.0.10 — Google login hiện đi qua native flow khác (theo `kafistockmobile-google-login.md` memory).
- `expo-asset` ~12.0.12 — không có `Asset.loadAsync`, không có `require()` trực tiếp asset module.
- `expo-web-browser` ~15.0.10 — không có `WebBrowser.openBrowserAsync`.

**⚠️ Cảnh báo trước khi xóa:**
- `expo-asset` và `expo-web-browser` ĐANG có trong `app.json > plugins`. Nếu xóa package mà không gỡ plugin, prebuild sẽ lỗi → **gỡ đồng thời** khỏi cả `package.json` lẫn `app.json`.
- Chạy `npx expo install --check` sau khi xóa để Expo SDK validate.
- Test full flow auth (Google), navigation, asset loading sau khi gỡ.
- Phương án an toàn: deprecate trong 1 commit riêng, mở build để verify trước khi merge.

**Có thể là transitive (không xóa, chỉ verify):**
- `react-native-reanimated` ~4.1.1 — có thể yêu cầu bởi `@react-navigation/*`.
- `react-native-worklets` ^0.8.1 — peer của reanimated.

**Hành động:** Chạy `npx depcheck` để xác nhận lần cuối, sau đó xóa từng package + plugin tương ứng.

### 🆕 1.6 — Xóa exports & file constants hoàn toàn dead

`grep_search` trong `src/` xác nhận **0 consumer** ngoài self-reference + index barrel:

| Symbol | File | Trạng thái |
|---|---|---|
| `API_TIMEOUT = 10000` | [constants/index.ts](src/constants/index.ts) line 53 | Không file nào dùng. `apiService` không có timeout config. → **xóa**. |
| `Colors` (default re-export) | [constants/index.ts](src/constants/index.ts) line 7 | Chỉ dùng trong `ProfileScreen` & `SettingsScreen` (sẽ xóa ở 1.1). → **xóa khỏi barrel**. |
| `IconSize`, `TouchTarget`, `ListItem`, `Avatar`, `Badge`, `Chip`, `Button`, `Input`, `Card` | [constants/components.ts](src/constants/components.ts) toàn bộ file | 0 consumer. → **xóa toàn bộ file** + line 35-46 trong index. |
| `AnimationDuration`, `AnimationEasing`, `SpringConfig`, `TimingConfig` | [constants/animations.ts](src/constants/animations.ts) toàn bộ file | 0 consumer. → **xóa toàn bộ file** + line 27-32 trong index. |

**Hành động:**
1. Xóa file `constants/components.ts` và `constants/animations.ts`.
2. Cập nhật [constants/index.ts](src/constants/index.ts):
   - Xóa dòng `export { default as Colors, ... } from './colors'` → đổi thành `export { Primary, Accent, Semantic, Neutral, Stock, Brand } from './colors'`.
   - Xóa block `export { ... } from './components'` (lines 35-46).
   - Xóa block `export { ... } from './animations'` (lines 27-32).
   - Xóa dòng `export const API_TIMEOUT = 10000`.

### 🆕 2.4 — Trích magic numbers ra constants

Tạo file mới [constants/timing.ts](src/constants/timing.ts):

```ts
/**
 * Timing constants — durations, delays, intervals
 */
export const Timing = {
  /** Reconnect delay sau khi SignalR mất kết nối */
  reconnectDelayMs: 5000,
  /** Delay trước khi gọi scrollToEnd cho FlatList chat */
  scrollToEndDelayMs: 80,
  /** Sleep nhỏ giữa các bước SignalR connect/subscribe */
  signalrConnectDelayMs: 120,
  /** Debounce cho input search (đã có hook `useDebounce` dùng số 500 hardcode) */
  searchDebounceMs: 500,
} as const;
```

Apply vào:
- [marketDataService.ts](src/services/marketDataService.ts) lines 67 (120ms), 242 + 268 (5000ms)
- [notificationHubService.ts](src/services/notificationHubService.ts) lines 133, 149 (5000ms)
- [AIScreen.tsx](src/screens/AIScreen.tsx) line 163 (80ms)
- [VNStockChartModule.tsx](src/components/modules/VNStockChartModule.tsx) line 158 (80ms)
- [AddTickerModal.tsx](src/components/modals/AddTickerModal.tsx) line 44 (`useDebounce(searchQuery, 500)`)

### 🆕 3.12 — Loại bỏ debounce setTimeout trùng lặp

Có sẵn [hooks/useDebounce.ts](src/hooks/useDebounce.ts) nhưng 3 module tự viết `setTimeout` debounce thủ công → refactor sang dùng hook chung:

| File | Lines |
|---|---|
| [VNStockChartModule.tsx](src/components/modules/VNStockChartModule.tsx) | 444, 451 (`searchTimerRef`) |
| [SessionInfoModule.tsx](src/components/modules/SessionInfoModule.tsx) | 54, 92 |
| [OrderMatchingModule.tsx](src/components/modules/OrderMatchingModule.tsx) | 82, 139 |

### 🆕 4.6 — Convert `function` declarations sang `React.FC` arrow

Theo coding-style, components phải là arrow function với `React.FC<Props>`:

| File | Line | Hiện tại |
|---|---|---|
| [NewsModule.tsx](src/components/modules/NewsModule.tsx) | 29 | `export function NewsModule({ onNewsPress }: NewsModuleProps)` |
| [NewsDetailScreen.tsx](src/screens/NewsDetailScreen.tsx) | 31 | `export function NewsDetailScreen()` |

**Sửa thành:**
```tsx
export const NewsModule: React.FC<NewsModuleProps> = ({ onNewsPress }) => { ... };
export const NewsDetailScreen: React.FC = () => { ... };
```

---

## 📦 Bổ sung commits

| Phase | Commit message |
|---|---|
| 1.5 | `chore(deps): remove unused @expo/vector-icons, expo-auth-session, expo-asset, expo-web-browser` |
| 1.6 | `chore(design): remove dead constants (components, animations, API_TIMEOUT, Colors barrel)` |
| 2.4 | `feat(design): add Timing constants for reconnect/scroll/debounce delays` |
| 2.4 | `refactor(market-data): use Timing.reconnectDelayMs instead of magic 5000` |
| 2.4 | `refactor(notification): use Timing.reconnectDelayMs in notificationHubService` |
| 2.4 | `refactor(ai): use Timing.scrollToEndDelayMs in chat scrollToEnd` |
| 3.12 | `refactor(price-board): replace inline debounce setTimeout with useDebounce hook` |
| 4.6 | `style(news): convert function declarations to React.FC arrow components` |
