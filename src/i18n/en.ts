/**
 * English translations
 */
import type { Translations } from './vi';

export const en: Translations = {
  // ─── Common ───────────────────────────────────────────────────────
  common: {
    loading: 'Loading...',
    retry: 'Retry',
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    close: 'Close',
    back: 'Back',
    create: 'Create',
    add: 'Add',
    delete: 'Delete',
    search: 'Search',
    yes: 'Yes',
    no: 'No',
    ok: 'Got it',
    notSet: 'Not set',
    comingSoon: 'Feature is under development, coming soon',
  },

  // ─── Navigation Tab Labels ─────────────────────────────────────────
  nav: {
    priceBoard: 'Price Board',
    ai: 'AI',
    groupHub: 'Groups',
    dashboard: 'Dashboard',
    more: 'More',
  },

  // ─── User Profile ──────────────────────────────────────────────────
  profile: {
    title: 'Account',
    sectionPersonal: 'Personal Info',
    sectionAccount: 'Account',
    sectionSettings: 'Settings',
    sectionIntegrations: 'Integrations',
    fullName: 'Full Name',
    email: 'Email',
    phone: 'Phone Number',
    subscription: 'Subscription',
    emailVerification: 'Email Verification',
    verified: 'Verified',
    notVerified: 'Not Verified',
    verify: 'Verify',
    logout: 'Log Out',
    defaultUser: 'User',
    themeLabel: 'Appearance',
    languageLabel: 'Language',
    language: 'Language / Ngôn ngữ',
    telegram: 'Telegram',
    telegramDesc: 'Receive real-time trading notifications',
    telegramLinked: 'Connected',
    telegramNotLinked: 'Not connected',
    telegramConnect: 'Connect Telegram',
    telegramConnecting: 'Opening Telegram...',
    telegramChatId: 'Chat ID',
  },

  // ─── Role labels ───────────────────────────────────────────────────
  role: {
    admin: 'Administrator',
    premium: 'Premium',
    user: 'User',
  },

  // ─── Subscription labels ───────────────────────────────────────────
  subscription: {
    free: 'Free',
    vip: 'VIP',
    'vip 1': 'VIP 1',
    'vip 2': 'VIP 2',
    'vip 3': 'VIP 3',
  },

  // ─── GroupHub / Messaging ──────────────────────────────────────────
  groupHub: {
    messages: 'Messages',
    notifications: 'Notifications',
    messagesSubtitle: 'Connect & chat',
    notificationsSubtitle: 'System updates',
    newChatTitle: 'New Conversation',
    newChatPlaceholder: 'Enter username...',
    newChatButton: 'Start Chat',
    newChatDescription: 'Enter the email or phone number of the person you want to message',
    newChatModalPlaceholder: 'Email or phone number...',
    searching: 'Searching...',
    userNotFound: 'User not found',
    emptyMessages: 'No messages yet',
    emptyMessagesSubtitle: 'Start a conversation with other users',
    emptyNotifications: 'No notifications',
    emptyNotificationsSubtitle: 'System notifications will appear here',
    notificationDetail: 'Notification Detail',
    markAllRead: 'Mark all as read',
    systemNotification: 'System Notification',
  },

  // ─── AI Screen ────────────────────────────────────────────────────
  ai: {
    headerTitle: 'AI Assistant',
    newChat: 'New chat',
    assistantSubtitle: 'Stock market analysis assistant',
    sessionCount: (n: number) => `${n} conversation${n !== 1 ? 's' : ''}`,
    thinking: 'Thinking...',
    inputPlaceholder: 'Type a message...',
    welcomeTitle: 'Hi! I\'m KF AI',
    welcomeSubtitle: 'Ask me anything about the Vietnamese stock market',
    suggestions: [
      'Analyze VCB stock today',
      'What support zone is VN-INDEX at?',
      'Which stocks are worth buying this week?',
    ] as string[],
    errorRetry: 'Retry',
    cannotAnswer: 'Sorry, I can\'t answer right now. Please try again later.',
    cannotSend: 'Failed to send message.',
    cannotLoad: 'Failed to load AI Chat. Please try again.',
    cannotCreate: 'Failed to create new conversation.',
    historyTitle: 'Chat History',
    historySubtitle: (n: number) => `${n} AI conversation${n !== 1 ? 's' : ''}`,
    untitledSession: 'AI Conversation',
    historyLoading: 'Loading history...',
    historyEmpty: 'No conversations yet',
    historyEmptySubtitle: 'Go back to AI and start a new conversation.',
    cannotLoadHistory: 'Failed to load chat history.',
    cannotRefreshHistory: 'Failed to refresh chat history.',
  },

  // ─── Price Board ──────────────────────────────────────────────────
  priceBoard: {
    tabWatchlist: 'Watchlist',
    tabMarket: 'Market',
    tabOverview: 'Overview',
    tabNews: 'News',
    tabChart: 'Chart',
    tabAnalysis: 'Analysis',
    tabFinancial: 'Financials',
    colTicker: 'Ticker',
    colPrice: 'Price',
    colChange: '+/-',
    colVolume: 'Volume',
    searchPlaceholder: 'Search ticker symbol...',
    selectWatchlist: 'Select watchlist',
    addTicker: 'Add ticker',
    createNew: 'Create new',
    noWatchlist: 'No watchlist',
    noWatchlistSubtitle: 'Create your first watchlist to track your favorite stocks',
    emptyWatchlist: 'Empty watchlist',
    emptyWatchlistSubtitle: 'Add stock tickers to this watchlist',
    cannotLoad: 'Failed to load watchlist',
    createWatchlist: 'Create new watchlist',
    watchlistNameLabel: 'Watchlist name',
    watchlistNamePlaceholder: 'e.g. My Favorite Stocks',
    chooseWatchlist: 'Choose watchlist',
    newsTitle: 'Market News',
    analysisTitle: 'Fundamental & Technical Analysis',
    cannotPerform: 'Cannot perform action',
  },

  // ─── Dashboard ────────────────────────────────────────────────────
  dashboard: {
    title: 'Dashboard',
    addModule: 'Add Module',
    emptyTitle: 'No modules yet',
    emptySubtitle: 'Tap "Add Module" to start customizing your home screen',
    comingSoon: 'Coming soon',
    addModuleTitle: 'Add New Module',
  },

  // ─── Chat Conversation ────────────────────────────────────────────
  chat: {
    inputPlaceholder: 'Message...',
    today: 'Today',
    yesterday: 'Yesterday',
  },

  // ─── Auth ─────────────────────────────────────────────────────────
  auth: {
    login: 'Log In',
    register: 'Register',
    email: 'Email',
    password: 'Password',
    forgotPassword: 'Forgot password?',
    noAccount: 'Don\'t have an account?',
    hasAccount: 'Already have an account?',
    loginButton: 'Log In',
    registerButton: 'Register',
  },

  // ─── Logout Dialog ────────────────────────────────────────────────
  logout: {
    title: 'Log Out',
    message: 'Are you sure you want to log out?',
    confirm: 'Log Out',
    cancel: 'Cancel',
  },

  // ─── Legal ────────────────────────────────────────────────────────
  legal: {
    sectionTitle: 'Legal & Policies',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    security: 'Security Policy',
  },
};
