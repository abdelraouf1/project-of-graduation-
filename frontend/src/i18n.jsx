import { createContext, useContext, useEffect, useState } from 'react';
import ltrCss from 'bootstrap/dist/css/bootstrap.min.css?url';
import rtlCss from 'bootstrap/dist/css/bootstrap.rtl.min.css?url';

const dict = {
  en: {
    nav_links: 'Private links', not_found: 'This page does not exist.', pause_video: 'Pause video', play_video: 'Play video', you: 'You', demo_need: 'I need CNC milling for spare parts',
    links_sub: 'Secret share links only people you send them to can open.', link_name: 'Link name', link_url: 'Web address (leave empty to share your company profile)', link_url_required: 'Web address',
    link_note: 'Note for the visitor', passcode: 'Passcode (optional)', expires_in: 'Expires', never: 'Never', days_1: 'In 1 day', days_7: 'In 7 days', days_30: 'In 30 days', create_link: 'Create link',
    total_links: 'Links', active_links: 'Active', total_views: 'Views', protected_links: 'With passcode', copy: 'Copy', copied: 'Copied', open: 'Open', revoke: 'Revoke', restore: 'Restore', remove: 'Delete',
    confirm_delete: 'Delete this link? Anyone holding it will lose access.', active: 'Active', revoked: 'Revoked', expired: 'Expired', views: 'views', no_links: 'No links yet. Create your first one above.',
    enter_passcode: 'This link is protected. Enter the passcode.', unlock: 'Unlock', shared_with_you: 'Shared with you', visit: 'Open the shared page',
    chat_title: 'Chat with the assistant', chat_hint: 'Ask about your requests, the platform, or who to source from.', chat_placeholder: 'Type a question...',
    engine_claude: 'Answered by Claude', engine_local: 'Answered by the built-in engine', thinking: 'Thinking...',
    improve_ai: 'Improve with AI', strength: 'Profile strength', suggested: 'Suggested description', use_text: 'Use this text',
    nav_home: 'Home', nav_directory: 'Directory', nav_assistant: 'AI Assistant', nav_dashboard: 'Dashboard', nav_requests: 'Requests',
    nav_messages: 'Messages', nav_admin: 'Admin', nav_profile: 'Profile', login: 'Log in', register: 'Sign up', logout: 'Log out',
    hero_kicker: 'Industrial networking, powered by AI', hero_title: 'Connect your factory to the whole industrial network',
    hero_sub: 'Find verified suppliers, manufacturers and partners, send collaboration requests and close deals in one digital platform.',
    cta_start: 'Get started free', cta_explore: 'Explore the network', stat_companies: 'Companies', stat_verified: 'Verified', stat_requests: 'Collaboration requests',
    features: 'Everything you need to collaborate', how: 'How it works', ai_title: 'Meet your AI sourcing assistant',
    ai_text: 'Describe what you need in plain words. The assistant ranks the best partners in the network and drafts your request for you.',
    try_ai: 'Try the assistant', gallery: 'Industry in action', ready: 'Ready to grow your industrial network?',
    search: 'Search companies, products, capabilities...', all_roles: 'All roles', factory: 'Factory', supplier: 'Supplier', manufacturer: 'Manufacturer', admin: 'Admin',
    verified: 'Verified', verified_only: 'Verified only', send_request: 'Send request', message: 'Message', report: 'Report', view: 'View profile',
    sent: 'Sent', received: 'Received', pending: 'Pending', proposal: 'Proposal', accepted: 'Accepted', declined: 'Declined',
    email: 'Email', password: 'Password', company_name: 'Company name', industry: 'Industry', city: 'City', country: 'Country', description: 'Description',
    capabilities: 'Capabilities (comma separated)', save: 'Save', send: 'Send', cancel: 'Cancel', title: 'Title', welcome: 'Welcome back',
    no_results: 'Nothing found', ai_need: 'What are you looking for?', ai_find: 'Find partners', ai_draft: 'Draft with AI', match: 'Match',
    unread: 'unread', notifications: 'Notifications', mark_read: 'Mark all read', activity: 'Monthly activity', status_breakdown: 'Request status', recent: 'Recent activity',
    accept: 'Accept', decline: 'Decline', send_proposal: 'Send proposal', price: 'Price (EGP)', write_message: 'Write a message...', select_chat: 'Select a conversation',
    users: 'Users', companies: 'Companies', reports: 'Reports', overview: 'Overview', verify: 'Verify', unverify: 'Remove badge', suspend: 'Suspend', activate: 'Activate', resolve: 'Resolve',
    footer: 'Industrial Networking and Collaboration Platform · Faculty of Computers and Information, Mansoura University',
  },
  ar: {
    nav_links: 'الروابط الخاصة', not_found: 'هذه الصفحة غير موجودة.', pause_video: 'إيقاف الفيديو', play_video: 'تشغيل الفيديو', you: 'أنت', demo_need: 'أحتاج خراطة CNC لقطع الغيار',
    links_sub: 'روابط مشاركة سرية لا يفتحها إلا من ترسلها إليه.', link_name: 'اسم الرابط', link_url: 'عنوان الويب (اتركه فارغاً لمشاركة ملف شركتك)', link_url_required: 'عنوان الويب',
    link_note: 'ملاحظة للزائر', passcode: 'رمز المرور (اختياري)', expires_in: 'ينتهي', never: 'أبداً', days_1: 'بعد يوم', days_7: 'بعد 7 أيام', days_30: 'بعد 30 يوماً', create_link: 'إنشاء الرابط',
    total_links: 'الروابط', active_links: 'النشطة', total_views: 'المشاهدات', protected_links: 'برمز مرور', copy: 'نسخ', copied: 'تم النسخ', open: 'فتح', revoke: 'إيقاف', restore: 'استعادة', remove: 'حذف',
    confirm_delete: 'حذف هذا الرابط؟ سيفقد كل من يملكه إمكانية الوصول.', active: 'نشط', revoked: 'موقوف', expired: 'منتهي', views: 'مشاهدة', no_links: 'لا توجد روابط بعد. أنشئ أول رابط من الأعلى.',
    enter_passcode: 'هذا الرابط محمي. أدخل رمز المرور.', unlock: 'فتح', shared_with_you: 'تمت مشاركته معك', visit: 'فتح الصفحة المشاركة',
    chat_title: 'تحدث مع المساعد', chat_hint: 'اسأل عن طلباتك أو المنصة أو عمن يمكنك التوريد منه.', chat_placeholder: 'اكتب سؤالك...',
    engine_claude: 'الإجابة من Claude', engine_local: 'الإجابة من المحرك المدمج', thinking: 'جارٍ التفكير...',
    improve_ai: 'حسّن بالذكاء الاصطناعي', strength: 'قوة الملف', suggested: 'وصف مقترح', use_text: 'استخدم هذا النص',
    nav_home: 'الرئيسية', nav_directory: 'الدليل', nav_assistant: 'المساعد الذكي', nav_dashboard: 'لوحة التحكم', nav_requests: 'الطلبات',
    nav_messages: 'الرسائل', nav_admin: 'الإدارة', nav_profile: 'الملف الشخصي', login: 'تسجيل الدخول', register: 'إنشاء حساب', logout: 'تسجيل الخروج',
    hero_kicker: 'شبكة صناعية مدعومة بالذكاء الاصطناعي', hero_title: 'اربط مصنعك بالشبكة الصناعية بأكملها',
    hero_sub: 'اعثر على موردين وشركات تصنيع وشركاء موثوقين، وأرسل طلبات التعاون وأتمم صفقاتك في منصة رقمية واحدة.',
    cta_start: 'ابدأ مجاناً', cta_explore: 'استكشف الشبكة', stat_companies: 'شركة', stat_verified: 'موثقة', stat_requests: 'طلب تعاون',
    features: 'كل ما تحتاجه للتعاون', how: 'كيف تعمل المنصة', ai_title: 'تعرف على مساعدك الذكي للتوريد',
    ai_text: 'صف ما تحتاجه بكلمات بسيطة. يرتب المساعد أفضل الشركاء في الشبكة ويكتب لك طلب التعاون.',
    try_ai: 'جرّب المساعد', gallery: 'الصناعة في الميدان', ready: 'هل أنت مستعد لتوسيع شبكتك الصناعية؟',
    search: 'ابحث عن شركات ومنتجات وقدرات...', all_roles: 'كل الأدوار', factory: 'مصنع', supplier: 'مورد', manufacturer: 'مُصنِّع', admin: 'مدير',
    verified: 'موثقة', verified_only: 'الموثقة فقط', send_request: 'إرسال طلب', message: 'رسالة', report: 'إبلاغ', view: 'عرض الملف',
    sent: 'المرسلة', received: 'الواردة', pending: 'قيد الانتظار', proposal: 'عرض', accepted: 'مقبول', declined: 'مرفوض',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', company_name: 'اسم الشركة', industry: 'المجال', city: 'المدينة', country: 'الدولة', description: 'الوصف',
    capabilities: 'القدرات (مفصولة بفواصل)', save: 'حفظ', send: 'إرسال', cancel: 'إلغاء', title: 'العنوان', welcome: 'مرحباً بعودتك',
    no_results: 'لا توجد نتائج', ai_need: 'ما الذي تبحث عنه؟', ai_find: 'ابحث عن شركاء', ai_draft: 'اكتب بالذكاء الاصطناعي', match: 'تطابق',
    unread: 'غير مقروءة', notifications: 'الإشعارات', mark_read: 'تحديد الكل كمقروء', activity: 'النشاط الشهري', status_breakdown: 'حالة الطلبات', recent: 'آخر الأنشطة',
    accept: 'قبول', decline: 'رفض', send_proposal: 'إرسال عرض', price: 'السعر (جنيه)', write_message: 'اكتب رسالة...', select_chat: 'اختر محادثة',
    users: 'المستخدمون', companies: 'الشركات', reports: 'البلاغات', overview: 'نظرة عامة', verify: 'توثيق', unverify: 'إزالة التوثيق', suspend: 'إيقاف', activate: 'تفعيل', resolve: 'تمت المعالجة',
    footer: 'منصة التواصل والتعاون الصناعي · كلية الحاسبات والمعلومات، جامعة المنصورة',
  },
};

export function applyLang(lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  let link = document.getElementById('bs-css');
  if (!link) { link = document.createElement('link'); link.id = 'bs-css'; link.rel = 'stylesheet'; document.head.prepend(link); }
  link.href = lang === 'ar' ? rtlCss : ltrCss;
  let cairo = document.getElementById('cairo-font');
  if (lang === 'ar') {
    if (!cairo) {
      cairo = document.createElement('link');
      cairo.id = 'cairo-font';
      cairo.rel = 'stylesheet';
      cairo.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap';
      document.head.appendChild(cairo);
    }
  } else if (cairo) cairo.remove();
}

const Ctx = createContext(null);
export function LangProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');
  useEffect(() => { applyLang(lang); localStorage.setItem('lang', lang); }, [lang]);
  const t = (k) => dict[lang][k] ?? dict.en[k] ?? k;
  return <Ctx.Provider value={{ lang, t, toggle: () => setLang(lang === 'en' ? 'ar' : 'en') }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
