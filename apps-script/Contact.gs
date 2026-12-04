// Contact form (2026-12-04). One action, contactSend, used by the About and
// credits pages. Those pages are public, so this action runs WITHOUT a session:
// treat every field as untrusted input.
// - plain text only: control characters and angle brackets are stripped, so
//   nothing can be injected into the email body as HTML
// - length capped on both fields
// - light rate limit per client fingerprint, and MailApp's own daily quota is
//   the outer limit, so a failure must be reported to the sender, never hidden
// The destination lives in ONE constant. Set it before deploying.
const CONTACT_TO = 'beshoy.atwan@gmail.com';
const CONTACT_ACTIONS = ['contactSend'];
const CONTACT_MAX_NAME = 80;
const CONTACT_MAX_EMAIL = 120;
const CONTACT_MAX_AGE = 3;
const CONTACT_MAX_PHONE = 25;
const CONTACT_MAX_MSG = 1200;
const CONTACT_PER_HOUR = 3;
const CONTACT_SUBJECT = 'رسالة جديدة من تطبيق حضور أطفال مارجرجس غيط العنب';
const CONTACT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function contactHandle(b) {
  const a = b && b.action;
  if (CONTACT_ACTIONS.indexOf(a) === -1) return null;
  if (a === 'contactSend') return contactSend_(b);
  return null;
}

function contactClean_(s, max) {
  var t = String(s == null ? '' : s);
  t = t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  t = t.replace(/[<>]/g, ' ');
  t = t.replace(/\r\n?/g, '\n');
  t = t.replace(/\n{3,}/g, '\n\n').trim();
  if (t.length > max) t = t.slice(0, max);
  return t;
}

// Cairo date and time written out in Arabic: "الجمعة 4 ديسمبر 2026، 1:15 ص".
function contactWhen_() {
  var tz = 'Africa/Cairo';
  var d = new Date();
  var day = Number(Utilities.formatDate(d, tz, 'd'));
  var mon = Number(Utilities.formatDate(d, tz, 'M'));
  var yr = Utilities.formatDate(d, tz, 'yyyy');
  var wd = Number(Utilities.formatDate(d, tz, 'u'));
  var h24 = Number(Utilities.formatDate(d, tz, 'H'));
  var mm = Utilities.formatDate(d, tz, 'mm');
  var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var days = ['', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
  var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return days[wd] + ' ' + day + ' ' + months[mon - 1] + ' ' + yr + '، ' + h12 + ':' + mm + ' ' + (h24 < 12 ? 'ص' : 'م');
}

function contactSend_(b) {
  var name = contactClean_(b && b.name, CONTACT_MAX_NAME);
  var email = contactClean_(b && b.email, CONTACT_MAX_EMAIL).replace(/\s+/g, '');
  var age = contactClean_(b && b.age, CONTACT_MAX_AGE).replace(/[^0-9]/g, '');
  var phone = contactClean_(b && b.phone, CONTACT_MAX_PHONE);
  var msg = contactClean_(b && b.message, CONTACT_MAX_MSG);
  if (name.length < 2) return { ok: false, error: 'bad_name' };
  if (!CONTACT_EMAIL_RE.test(email)) return { ok: false, error: 'bad_email' };
  if (!/^\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 120) return { ok: false, error: 'bad_age' };
  if (phone.replace(/[^0-9]/g, '').length < 7) return { ok: false, error: 'bad_phone' };
  if (msg.length < 5) return { ok: false, error: 'bad_message' };
  if (!CONTACT_TO || CONTACT_TO.indexOf('@') === -1) return { ok: false, error: 'no_address' };
  var fp = String((b && b.fp) || 'anon').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'anon';
  var key = 'contact_' + fp;
  try {
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get(key) || 0);
    if (n >= CONTACT_PER_HOUR) return { ok: false, error: 'rate_limited' };
    cache.put(key, String(n + 1), 3600);
  } catch (e) {}
  // Message first, then his data block at the end. Plain text only.
  var body = msg + '\n\n——\n'
    + 'الاسم: ' + name + '\n'
    + 'الإيميل: ' + email + '\n'
    + 'السن: ' + age + '\n'
    + 'التليفون: ' + phone + '\n'
    + 'الوقت: ' + contactWhen_();
  try {
    MailApp.sendEmail({
      to: CONTACT_TO,
      replyTo: email,
      subject: CONTACT_SUBJECT,
      body: body,
    });
  } catch (e) {
    return { ok: false, error: 'mail_failed' };
  }
  return { ok: true };
}
