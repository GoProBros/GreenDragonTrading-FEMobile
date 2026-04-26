/**
 * Vietnamese translations (default locale)
 * This file is the source-of-truth type definition.
 */
export const vi = {
  // ─── Common ───────────────────────────────────────────────────────
  common: {
    loading: 'Đang tải...',
    retry: 'Thử lại',
    cancel: 'Hủy',
    confirm: 'Xác nhận',
    save: 'Lưu',
    close: 'Đóng',
    back: 'Quay lại',
    create: 'Tạo',
    add: 'Thêm',
    delete: 'Xóa',
    search: 'Tìm kiếm',
    yes: 'Có',
    no: 'Không',
    ok: 'Đã hiểu',
    notSet: 'Chưa cập nhật',
    comingSoon: 'Tính năng đang được phát triển, sắp ra mắt',
  },

  // ─── Navigation Tab Labels ─────────────────────────────────────────
  nav: {
    priceBoard: 'Bảng giá',
    ai: 'AI',
    groupHub: 'Groups',
    dashboard: 'Dashboard',
    more: 'Thêm',
  },

  // ─── User Profile ──────────────────────────────────────────────────
  profile: {
    title: 'Tài khoản',
    sectionPersonal: 'Thông tin cá nhân',
    sectionAccount: 'Tài khoản',
    sectionSettings: 'Cài đặt',
    sectionIntegrations: 'Liên kết',
    fullName: 'Họ và tên',
    email: 'Email',
    phone: 'Số điện thoại',
    subscription: 'Gói dịch vụ',
    emailVerification: 'Xác thực email',
    verified: 'Đã xác thực',
    notVerified: 'Chưa xác thực',
    verify: 'Xác thực',
    logout: 'Đăng xuất',
    defaultUser: 'Người dùng',
    themeLabel: 'Giao diện',
    languageLabel: 'Ngôn ngữ',
    language: 'Ngôn ngữ / Language',
    telegram: 'Telegram',
    telegramDesc: 'Nhận thông báo giao dịch thời gian thực',
    telegramLinked: 'Đã liên kết',
    telegramNotLinked: 'Chưa liên kết',
    telegramConnect: 'Kết nối Telegram',
    telegramConnecting: 'Đang mở Telegram...',
    telegramChatId: 'Mã chat',
  },

  // ─── Role labels ───────────────────────────────────────────────────
  role: {
    admin: 'Quản trị viên',
    premium: 'Premium',
    user: 'Người dùng',
  },

  // ─── Subscription labels ───────────────────────────────────────────
  subscription: {
    free: 'Miễn phí',
    vip: 'VIP',
    'vip 1': 'VIP 1',
    'vip 2': 'VIP 2',
    'vip 3': 'VIP 3',
  },

  // ─── GroupHub / Messaging ──────────────────────────────────────────
  groupHub: {
    messages: 'Tin nhắn',
    notifications: 'Thông báo',
    messagesSubtitle: 'Kết nối & trò chuyện',
    notificationsSubtitle: 'Cập nhật từ hệ thống',
    newChatTitle: 'Cuộc trò chuyện mới',
    newChatPlaceholder: 'Nhập tên người dùng...',
    newChatButton: 'Bắt đầu trò chuyện',
    newChatDescription: 'Nhập email hoặc số điện thoại của người bạn muốn nhắn tin',
    newChatModalPlaceholder: 'Email hoặc số điện thoại...',
    searching: 'Đang tìm kiếm...',
    userNotFound: 'Không tìm thấy người dùng',
    emptyMessages: 'Chưa có tin nhắn',
    emptyMessagesSubtitle: 'Bắt đầu trò chuyện với những người dùng khác',
    emptyNotifications: 'Chưa có thông báo',
    emptyNotificationsSubtitle: 'Các thông báo hệ thống sẽ xuất hiện ở đây',
    notificationDetail: 'Chi tiết thông báo',
    markAllRead: 'Đánh dấu tất cả đã đọc',
    systemNotification: 'Thông báo hệ thống',
  },

  // ─── AI Screen ────────────────────────────────────────────────────
  ai: {
    headerTitle: 'Trợ lý AI',
    newChat: 'Đoạn chat mới',
    assistantSubtitle: 'Trợ lý phân tích chứng khoán',
    sessionCount: (n: number) => `${n} hội thoại`,
    thinking: 'Đang xử lý...',
    inputPlaceholder: 'Nhập tin nhắn...',
    welcomeTitle: 'Xin chào! Tôi là KF AI',
    welcomeSubtitle: 'Hỏi tôi bất cứ điều gì về thị trường chứng khoán Việt Nam',
    suggestions: [
      'Phân tích cổ phiếu VCB hôm nay',
      'VN-INDEX đang ở vùng hỗ trợ nào?',
      'Cổ phiếu nào đáng mua tuần này?',
    ] as string[],
    errorRetry: 'Thử lại',
    cannotAnswer: 'Xin lỗi, tôi chưa thể trả lời lúc này. Vui lòng thử lại sau.',
    cannotSend: 'Không thể gửi tin nhắn.',
    cannotLoad: 'Không thể tải AI Chat. Vui lòng thử lại.',
    cannotCreate: 'Không thể tạo hội thoại mới.',
    historyTitle: 'Lịch sử hội thoại',
    historySubtitle: (n: number) => `${n} hội thoại AI`,
    untitledSession: 'Hội thoại AI',
    historyLoading: 'Đang tải lịch sử...',
    historyEmpty: 'Chưa có hội thoại',
    historyEmptySubtitle: 'Hãy quay lại AI và bắt đầu một cuộc trò chuyện mới.',
    cannotLoadHistory: 'Không thể tải lịch sử hội thoại.',
    cannotRefreshHistory: 'Không thể làm mới lịch sử hội thoại.',
  },

  // ─── Price Board ──────────────────────────────────────────────────
  priceBoard: {
    tabWatchlist: 'Danh mục',
    tabMarket: 'Thị trường',
    tabOverview: 'Tổng quan',
    tabNews: 'Tin tức',
    tabChart: 'Biểu đồ',
    tabAnalysis: 'Phân tích',
    tabFinancial: 'Tài chính',
    colTicker: 'Mã CK',
    colPrice: 'Khớp',
    colChange: '+/-',
    colVolume: 'Tổng KL',
    searchPlaceholder: 'Tìm mã chứng khoán...',
    selectWatchlist: 'Chọn danh mục',
    addTicker: 'Thêm mã',
    createNew: 'Tạo mới',
    noWatchlist: 'Chưa có danh mục',
    noWatchlistSubtitle: 'Tạo danh mục đầu tiên để theo dõi cổ phiếu yêu thích',
    emptyWatchlist: 'Danh mục trống',
    emptyWatchlistSubtitle: 'Thêm mã cổ phiếu vào danh mục này',
    cannotLoad: 'Không thể tải danh mục',
    createWatchlist: 'Tạo danh mục mới',
    watchlistNameLabel: 'Tên danh mục',
    watchlistNamePlaceholder: 'VD: Danh mục cổ phiếu yêu thích',
    chooseWatchlist: 'Chọn danh mục',
    newsTitle: 'Tin tức thị trường',
    analysisTitle: 'Phân tích cơ bản & kỹ thuật',
    cannotPerform: 'Không thể thực hiện',
  },

  // ─── Dashboard ────────────────────────────────────────────────────
  dashboard: {
    title: 'Dashboard',
    addModule: 'Thêm Module',
    emptyTitle: 'Chưa có module',
    emptySubtitle: 'Nhấn "Thêm Module" để bắt đầu tuỳ chỉnh trang chủ của bạn',
    comingSoon: 'Sắp có',
    addModuleTitle: 'Thêm Module Mới',
  },

  // ─── Chat Conversation ────────────────────────────────────────────
  chat: {
    inputPlaceholder: 'Tin nhắn...',
    today: 'Hôm nay',
    yesterday: 'Hôm qua',
  },

  // ─── Auth ─────────────────────────────────────────────────────────
  auth: {
    login: 'Đăng nhập',
    register: 'Đăng ký',
    email: 'Email',
    password: 'Mật khẩu',
    forgotPassword: 'Quên mật khẩu?',
    noAccount: 'Chưa có tài khoản?',
    hasAccount: 'Đã có tài khoản?',
    loginButton: 'Đăng nhập',
    registerButton: 'Đăng ký',
  },

  // ─── Logout Dialog ────────────────────────────────────────────────
  logout: {
    title: 'Đăng xuất',
    message: 'Bạn có chắc chắn muốn đăng xuất không?',
    confirm: 'Đăng xuất',
    cancel: 'Hủy',
  },

  // ─── Legal ────────────────────────────────────────────────────────
  legal: {
    sectionTitle: 'Pháp lý & Điều khoản',
    privacy: 'Chính sách quyền riêng tư',
    terms: 'Điều khoản sử dụng',
    security: 'Chính sách bảo mật',
  },
};

export type Translations = typeof vi;
