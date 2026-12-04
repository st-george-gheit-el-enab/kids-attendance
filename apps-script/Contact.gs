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
const CONTACT_MAX_MSG = 1200;
const CONTACT_PER_HOUR = 3;

function contactHandle(b) {
  const a = b && b.action;
  if (CONTACT_ACTIONS.indexOf(a) === -1) return null;
  if (a === 'contactSend') return contactSend_(b);
  return null;
}

function contactClean_(s, max) {
  let t = String(s == null ? '' : s);
  t = t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  t = t.replace(/[<>]/g, ' ');
  t = t.replace(/\r\n?/g, '\n');
  t = t.replace(/\n{3,}/g, '\n\n').trim();
  if (t.length > max) t = t.slice(0, max);
  return t;
}

function contactSend_(b) {
  const name = contactClean_(b && b.name, CONTACT_MAX_NAME);
  const msg = contactClean_(b && b.message, CONTACT_MAX_MSG);
  if (name.length < 2) return { ok: false, error: 'bad_name' };
  if (msg.length < 5) return { ok: false, error: 'bad_message' };
  if (!CONTACT_TO || CONTACT_TO.indexOf('@') === -1) return { ok: false, error: 'no_address' };
  const fp = String((b && b.fp) || 'anon').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'anon';
  const key = 'contact_' + fp;
  try {
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get(key) || 0);
    if (n >= CONTACT_PER_HOUR) return { ok: false, error: 'rate_limited' };
    cache.put(key, String(n + 1), 3600);
  } catch (e) {}
  const when = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
  try {
    MailApp.sendEmail({
      to: CONTACT_TO,
      subject: 'رسالة من صفحة «عن التطبيق»',
      body: 'الاسم: ' + name + '\n\nالرسالة:\n' + msg + '\n\n—\nأُرسلت من صفحة «عن التطبيق» في تطبيق حضور خدمة الأطفال.\nالوقت (القاهرة): ' + when,
    });
  } catch (e) {
    return { ok: false, error: 'mail_failed' };
  }
  return { ok: true };
}
