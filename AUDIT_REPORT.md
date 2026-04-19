# KafiStockMobile — Audit Report

> Generated: 2026-04-19  
> Status tracking: Đánh dấu `[x]` khi đã fix

---

## 🔴 CRITICAL (Fix ngay)

### C1 — Lưu mật khẩu dạng plain text
- **File:** `src/services/auth/authService.ts` — `saveCredentials()`
- **Vấn đề:** Password được lưu thẳng vào `AsyncStorage` không mã hóa
- **Rủi ro:** Bất kỳ app nào root device đều đọc được
- [x] Fixed

### C2 — Token refresh race condition
- **File:** `src/services/api.ts` — `request()` method
- **Vấn đề:** Dùng `boolean isRefreshing` để lock — nếu 2 request 401 cùng lúc, cả 2 đều pass check trước khi flag được set
- **Fix:** Thay bằng Promise-lock: `this.refreshPromise: Promise<string | null> | null = null`
  ```typescript
  if (!this.refreshPromise) {
    this.refreshPromise = this.refreshAccessToken().finally(() => {
      this.refreshPromise = null;
    });
  }
  const newToken = await this.refreshPromise;
  ```
- [x] Fixed

---

## 🟠 HIGH (Ưu tiên cao)

### H1 — setTimeout không clear khi unmount
- **File:** `src/hooks/auth/useForgotPasswordFlow.ts`
- **Vấn đề:** `setTimeout(() => setVisible(false), AUTO_CLOSE_DELAY_MS)` không có cleanup → setState trên unmounted component
- **Fix:**
  ```typescript
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // khi set:
  timerRef.current = setTimeout(() => setVisible(false), AUTO_CLOSE_DELAY_MS);
  // cleanup:
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);
  ```
- [x] Fixed

### H2 — SignalR unsubscribe không await được trong cleanup
- **File:** `src/hooks/priceBoard/useStockDetail.ts`
- **Vấn đề:** `useEffect` cleanup là synchronous — `unsubscribeFromTradeUpdates()` async bị fire-and-forget
- **Fix:** Dùng pattern `cancelled = true` trong cleanup, tách logic unsubscribe:
  ```typescript
  let cancelled = false;
  return () => {
    cancelled = true;
    unsubBatch();
    unsubSingle();
    void marketDataService.unsubscribeFromTradeUpdates(ticker);
  };
  ```
- [x] Fixed

### H3 — AppState listener cleanup không đảm bảo
- **File:** `src/context/notification/NotificationContext.tsx`
- **Vấn đề:** Cleanup listener nằm trong effect phụ thuộc `isAuthenticated` → nếu state đổi lúc effect đang chạy, listener bị leak
- **Fix:** Dùng `useRef` để lưu subscription:
  ```typescript
  const subRef = useRef<ReturnType<typeof AppState.addEventListener> | null>(null);
  subRef.current = AppState.addEventListener(...);
  return () => subRef.current?.remove();
  ```
- [x] Fixed

### H4 — Animation loop không dừng khi unmount
- **File:** `src/screens/auth/LoginScreen.tsx`
- **Vấn đề:** `Animated.loop(...).start()` chạy mãi, không có `.stop()` khi component unmount → CPU/battery waste
- **Fix:**
  ```typescript
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  useEffect(() => {
    animRef.current = Animated.loop(Animated.sequence([...]));
    animRef.current.start();
    return () => animRef.current?.stop();
  }, []);
  ```
- [x] Fixed

### H5 — Race condition trong watchlist fetch
- **File:** `src/hooks/priceBoard/useWatchlistApi.ts`
- **Vấn đề:** Async fetch không có `mounted` flag → setState sau unmount
- **Fix:**
  ```typescript
  useEffect(() => {
    let mounted = true;
    fetchWatchlists().then(() => { if (!mounted) return; ... });
    return () => { mounted = false; };
  }, []);
  ```
- [x] Fixed

### M1 — `MessageBubble` không được memo hóa
- **File:** `src/components/ai/MessageBubble.tsx`
- **Vấn đề:** Render trong FlatList nhưng không dùng `React.memo` → re-render toàn bộ list khi parent update
- **Fix:** `export const MessageBubble = React.memo(({ msg }: Props) => { ... });`
- [x] Fixed

### M2 — FlatList dùng index làm key
- **File:** `src/components/priceBoard/SymbolSearchPanel.tsx`
- **Vấn đề:** `results.map((item, idx) => ...)` dùng `idx` không ổn định
- **Fix:** `results.map((item) => <TouchableOpacity key={item.ticker} ...>)`
- [x] Fixed

### M3 — Unhandled promise rejection (silent catch)
- **File:** `src/hooks/priceBoard/useStockDetail.ts`
- **Vấn đề:** `marketDataService.subscribeToTradeUpdates(ticker).catch(() => {})` nuốt lỗi im lặng
- **Fix:** Log lỗi trong DEV: `catch(err => { if (__DEV__) console.error('[useStockDetail]', err); })`
- [x] Fixed

### M4 — Request không có AbortController
- **File:** `src/hooks/priceBoard/useMarketTickers.ts`
- **Vấn đề:** Filter thay đổi nhanh → response cũ override response mới (stale response)
- **Fix:**
  ```typescript
  useEffect(() => {
    const controller = new AbortController();
    fetchTickers(controller.signal);
    return () => controller.abort();
  }, [filter]);
  ```
- [x] Fixed

### M5 — Business logic trong AIScreen
- **File:** `src/screens/ai/AIScreen.tsx`
- **Vấn đề:** Session management phức tạp nằm thẳng trong screen component
- **Fix:** Extract thành `useAIChatSession()` hook
- [x] Fixed

### M6 — `isSuccess` check không tối ưu cho array rỗng
- **File:** `src/hooks/priceBoard/useWatchlistApi.ts`
- **Vấn đề:** `if (response.isSuccess && response.data)` bỏ qua array rỗng `[]` (falsy)
- **Fix:** `if (response.isSuccess) { setWatchlists(response.data ?? []); }`
- [x] Fixed

### M7 — Thiếu handler navigation khi token hết hạn
- **File:** `src/services/api.ts` + `src/context/AuthContext.tsx`
- **Vấn đề:** `this.unauthorizedHandler?.()` là optional call — nếu chưa set, user không được điều hướng về Login
- **Fix:** Đảm bảo AuthProvider luôn set handler ngay khi mount
- [x] Fixed

### M8 — i18n không nhất quán
- **File:** Nhiều file trong `src/screens/`
- **Vấn đề:** Mix giữa hardcode string tiếng Việt và `strings.*` từ i18n system
- **Fix:** Luôn dùng `strings.path.to.key`, không hardcode UI text
- [x] Fixed

### M9 — Unsafe cast không có type guard
- **File:** `src/hooks/auth/useForgotPasswordFlow.ts`
- **Vấn đề:** `(v as string[]).join(', ')` — cast không kiểm tra
- **Fix:** `if (Array.isArray(v)) mapped[k.toLowerCase()] = v.join(', ');`
- [ ] Fixed

### M10 — Hardcode fallback URL production
- **File:** `src/services/api.ts` (line 12)
- **Vấn đề:** `EXPO_PUBLIC_API_URL ?? 'https://chung-khoan-api.techleaf.pro'` fallback hardcoded
- **Fix:** Throw lỗi rõ ràng thay vì fallback im lặng
- [x] Fixed

---

## 🟢 LOW / PERFORMANCE

### P1 — FlatList ticker thiếu optimization props
- **File:** `src/screens/priceBoard/PriceBoardScreen.tsx`
- **Vấn đề:** Với 1000+ ticker, không có `maxToRenderPerBatch`, `removeClippedSubviews`, `windowSize`
- **Fix:**
  ```tsx
  <FlatList
    maxToRenderPerBatch={20}
    updateCellsBatchingPeriod={50}
    removeClippedSubviews
    windowSize={10}
    {...}
  />
  ```
- [x] Fixed
- **File:** `src/components/dashboard/modules/heatmap/squarify.ts` (caller)
- **Vấn đề:** Tính lại layout mỗi render → heatmap lag
- **Fix:** `const layout = useMemo(() => squarify(data, rect), [data, rect]);`
- [x] Fixed (đã có useMemo trong useHeatmapData.ts)

### P3 — Chat history không có pagination
- **File:** `src/screens/ai/AIChatHistoryScreen.tsx`
- **Vấn đề:** Load toàn bộ sessions một lần
- **Fix:** Implement `onEndReached` + cursor-based pagination
- [ ] Fixed — **Blocked**: Backend `GET /chat/sessions` trả về flat array, không support cursor/pageIndex. Cần backend change trước.

### P4 — Inconsistent export style (service layer)
- **File:** `src/services/auth/authService.ts` vs `src/services/api.ts`
- **Vấn đề:** `export default new AuthService()` vs `ApiService.getInstance()` — không nhất quán
- **Fix:** Chuẩn hóa tất cả service export: `export const xxxService = new XxxService();`
- [x] Fixed

### P5 — Deep linking chưa được cấu hình
- **File:** `src/navigation/MainNavigator.tsx`
- **Vấn đề:** Push notification không thể navigate đến stock/chat cụ thể
- **Fix:** Thêm `linking` config vào `NavigationContainer`
- [x] Fixed

---

## Tổng kết

| Mức độ | Số vấn đề | Files chính |
|--------|-----------|-------------|
| 🔴 Critical | 2 | `api.ts`, `authService.ts` |
| 🟠 High | 5 | `useForgotPasswordFlow`, `useStockDetail`, `NotificationContext`, `LoginScreen`, `useWatchlistApi` |
| 🟡 Medium | 10 | `MessageBubble`, `SymbolSearchPanel`, `AIScreen`, `useMarketTickers`, … |
| 🟢 Low/Perf | 5 | `PriceBoardScreen`, `squarify`, `AIChatHistoryScreen`, navigation |
| **Tổng** | **22** | |
