// Offline help bot: answers common questions, reports the user's own activity and suggests partners.
import { matchReason } from './match.js';

const TOPICS = [
  [/private|share|link|خاص|رابط|روابط|مشارك/i,
    'Open "Private links" to create a secret link to your profile or to any web page. You can add a passcode and an expiry date, see the view count, and revoke it at any time.',
    'افتح "الروابط الخاصة" لإنشاء رابط سري لملف شركتك أو لأي صفحة. يمكنك إضافة رمز مرور وتاريخ انتهاء ومتابعة عدد المشاهدات وإيقافه في أي وقت.'],
  [/proposal|request|how.*collab|عرض|عروض|طلب/i,
    'Open a company page and press "Send request". The receiver replies with a proposal or declines, then you accept or decline. Track it under Requests.',
    'افتح صفحة الشركة واضغط "إرسال طلب". يرد الطرف الآخر بعرض أو يرفض، ثم تقبل أو ترفض العرض. تابع الحالة من صفحة الطلبات.'],
  [/verif|badge|توثيق|موثق/i,
    'The admin team reviews companies and grants the Verified badge. A complete profile with certifications helps.',
    'يراجع فريق الإدارة الشركات ويمنح شارة التوثيق. اكتمال الملف وإضافة الشهادات يساعدان.'],
  [/messag|chat|contact|رساله|رسالة|رسائل|تواصل/i,
    'Press "Message" on a company page, or open Messages to continue a conversation.',
    'اضغط "رسالة" في صفحة الشركة، أو افتح صفحة الرسائل لمتابعة محادثة.'],
  [/profile|edit|photo|ملف|تعديل|صورة/i,
    'Open your profile from the person icon. "Improve with AI" scores your profile and suggests a description.',
    'افتح ملفك من أيقونة الشخص. زر "حسّن بالذكاء الاصطناعي" يقيّم الملف ويقترح وصفاً.'],
  [/report|fraud|spam|بلاغ|ابلاغ|إبلاغ|شكوى/i,
    'Use "Report" on the company page. Admins review every report.',
    'استخدم زر "إبلاغ" في صفحة الشركة، ويراجع المدير كل بلاغ.'],
];

export function helpAnswer(question, { language, account, ranked }) {
  const ar = language === 'ar';
  const say = (en, arabic, companies = []) => ({ answer: ar ? arabic : en, companies });

  if (/^\s*(hi|hello|hey|مرحبا|اهلا|أهلا|السلام)/i.test(question)) {
    return say('Hello! Ask me about your requests, how the platform works, or describe what you need to source.',
      'أهلاً! اسألني عن طلباتك أو طريقة استخدام المنصة، أو صف ما تريد توريده.');
  }
  if (/(my|how many).*(request|proposal|message)|status|طلباتي|رسائلي|حالة|كم /i.test(question)) {
    const count = (s) => account.requests.filter((r) => r.status === s).length;
    return say(
      `You have ${account.requests.length} recent requests: ${count('pending')} pending, ${count('proposal')} with a proposal, ${count('accepted')} accepted, ${count('declined')} declined. Unread messages: ${account.unreadMessages}.`,
      `لديك ${account.requests.length} من الطلبات الأخيرة: ${count('pending')} قيد الانتظار، ${count('proposal')} بها عرض، ${count('accepted')} مقبولة، ${count('declined')} مرفوضة. الرسائل غير المقروءة: ${account.unreadMessages}.`);
  }
  const topic = TOPICS.find(([re]) => re.test(question));
  const found = ranked.filter((c) => c.score >= 30).slice(0, 3)
    .map((c) => ({ id: c.id, name: c.name, score: c.score, reason: matchReason(c, language) }));
  // A "how do I..." question wants instructions even if it mentions an industry word
  if (topic && (!found.length || /how|what|why|كيف|ما هي|ماذا/i.test(question))) return say(topic[1], topic[2]);
  if (found.length) return say('These companies look like a good fit:', 'هذه الشركات تبدو مناسبة لك:', found);
  return say('I can help with requests, messages, verification, private links and finding partners. Try: "I need CNC milling for spare parts".',
    'يمكنني المساعدة في الطلبات والرسائل والتوثيق والروابط الخاصة والبحث عن شركاء. جرّب: "أحتاج خراطة قطع غيار".');
}
