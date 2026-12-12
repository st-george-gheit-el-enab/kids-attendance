/**
 * تحضير الدروس — lesson preparation.
 *
 * Additive module: nothing here runs unless the client asks for one of these actions, and no
 * existing tab or action changes. Registered with one line in Code.gs handleInner_.
 *
 * One row per lesson in «تحضير الدروس». A lesson belongs to a service (مدارس أحد / الألحان) and a
 * family (or none = every family), sits on a service date, and carries up to 3 attachments in
 * Drive (images or PDF, 5 MB each). The day after its date a lesson stops being editable and the
 * sweep marks it محذوف (soft: the row and its files stay, so it can be restored).
 */

const LESSONS_TAB = 'تحضير الدروس';
const LESSONS_HEAD = ['id', 'الخدمة', 'الأسرة', 'التاريخ', 'العنوان', 'النص', 'المرفقات', 'بواسطة', 'الاسم', 'الوقت', 'محذوف'];
const LESSONS_MAX_FILES = 3;
const LESSONS_MAX_BYTES = 5 * 1024 * 1024;
const LESSONS_MIME = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/;

function lessonsSheet_() { return ensureTab(LESSONS_TAB, LESSONS_HEAD); }

function lessonsDateStr_(v) {
    // The Sheet can hand the date back as a real date value; the list compares plain strings, so normalize.
    if (v instanceof Date) return Utilities.formatDate(v, 'Africa/Cairo', 'yyyy-MM-dd');
    return String(v || '').slice(0, 10);
}

function lessonsRows_() {
    // The tab is created on first use: reading a project that has never saved a lesson must not throw.
    if (!ss().getSheetByName(LESSONS_TAB)) lessonsSheet_();
    const t = table(LESSONS_TAB);
    return t.data.map((r, i) => ({
        row: i + 2,
        id: String(r[0] || ''),
        svc: String(r[1] || ''),
        cls: String(r[2] || ''),
        date: lessonsDateStr_(r[3]),
        title: String(r[4] || ''),
        text: String(r[5] || ''),
        files: String(r[6] || ''),
        by: String(r[7] || ''),
        byName: String(r[8] || ''),
        at: r[9] instanceof Date ? Utilities.formatDate(r[9], 'Africa/Cairo', 'yyyy-MM-dd HH:mm') : String(r[9] || ''),
        deleted: String(r[10] || '') === 'نعم',
    })).filter(x => !!x.id);
}

function lessonsFiles_(raw) {
    // Stored as "id|name|mime|size" joined by "\n". A broken row yields what it can.
    return String(raw || '').split('\n').filter(Boolean).map(line => {
        const p = line.split('|');
        return { id: p[0] || '', name: p[1] || '', mime: p[2] || '', size: Number(p[3]) || 0 };
    }).filter(f => !!f.id);
}

function lessonsFilesStr_(files) {
    return (files || []).map(f => [f.id, f.name, f.mime, f.size].join('|')).join('\n');
}

function lessonsFolder_() {
    const prop = PropertiesService.getScriptProperties();
    const saved = prop.getProperty('LESSONS_FOLDER');
    if (saved) { try { const f = DriveApp.getFolderById(saved); if (!f.isTrashed()) return f; } catch (e) {} }
    const it = DriveApp.getFoldersByName('حضور الأطفال - تحضير الدروس');
    const f = it.hasNext() ? it.next() : DriveApp.createFolder('حضور الأطفال - تحضير الدروس');
    prop.setProperty('LESSONS_FOLDER', f.getId());
    return f;
}

function lessonsToday_() { return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'); }

function lessonsCanPrepare_(sess, cls) {
    // An admin prepares anywhere; an أمين inside his stage+branch; a خادم in a family assigned to him.
    // A خادم also needs the «تحضير الدروس» permission on his account (the أمين rank covers it).
    if (sess.role === 'admin') return true;
    if (sess.role === 'parent') return false;
    if (!sess.leader && !need(sess, 'prep')) return false;
    if (sess.leader) {
        const c = lessonsCls_(cls);
        if (!c) return false;
        return String(c.stage || '') === String(sess.leaderStage || '') &&
            (String(sess.leaderStage || '') === 'شباب' || String(c.sex || '') === String(sess.leaderSex || ''));
    }
    const mine = lessonsFamsOf_(sess);
    return !cls || mine.indexOf(cls) !== -1;
}

function lessonsSeesOther_(sess, x) {
    if (sess.role === 'admin') return true;
    if (sess.role === 'parent') return false;
    if (sess.priest) return need(sess, 'prep') || need(sess, 'othersLessons');
    const c = lessonsCls_(x.cls);
    if (!c) return false;
    if (sess.leader) {
        if (String(c.stage || '') !== String(sess.leaderStage || '')) return false;
        return String(sess.leaderStage || '') === 'شباب' || String(c.sex || '') === String(sess.leaderSex || '');
    }
    return false;
}

function lessonsCls_(id) {
    const hit = classesList().filter(c => String(c.id) === String(id))[0];
    return hit ? { id: String(hit.id), name: String(hit.name || ''), stage: String(hit.stage || ''), sex: String(hit.sex || '') } : null;
}

function lessonsFamsOf_(sess) {
    // The same families the rest of the app says he holds: his own family plus every assignment
    // in «تكليف الأسر» (teacherFamSet_ does this for an account row; here we work from the session).
    const set = {};
    if (sess.cls) set[String(sess.cls)] = true;
    try { famTeachersList().forEach(x => { if (String(x.teacher) === String(sess.username)) set[x.cls] = true; }); } catch (e) {}
    return Object.keys(set);
}

function lessonsNotif_(to, title, text, ref) {
    // In-app bell row, deduped on the ref so an hourly trigger can never double a reminder.
    try {
        const sh = ensureTab(TAB_NOTIF, NOTIF_HEAD);
        const t = table(TAB_NOTIF);
        if (t.data.some(r => String(r[1]) === String(to) && String(r[5]) === String(ref))) return false;
        sh.appendRow([Utilities.getUuid(), String(to), 'درس', title, text, String(ref), cairoNow('yyyy-MM-dd HH:mm'), '']);
        return true;
    } catch (e) { return false; }
}

/** Router. Returns null for any action that is not ours (Code.gs keeps trying the others). */
function lessonsHandle(b) {
    const a = b && b.action;
    if (['lessonList', 'lessonFams', 'lessonTeachers', 'lessonAdd', 'lessonEdit', 'lessonArchive', 'lessonFile', 'lessonFileGet', 'lessonRestore', 'prepPlan'].indexOf(a) === -1) return null;
    const sess = auth(b);
    if (!sess) return { ok: false, error: 'not_logged_in' };
    if (sess.mustChange) return { ok: false, error: 'must_change' };

    if (a === 'lessonList') {
        const from = String(b.from || '');
        const to = String(b.to || '');
        const today = lessonsToday_();
        // Who sees a lesson that is not his own (his rule, 6 Dec):
        //   admin  → everything.
        //   أب كاهن → everything, read only, and only when «دروس الآخرين» is granted to him.
        //   أمين خدمة → only teachers inside his own stage (and branch), never another stage.
        //   خادم   → his own only.
        //   ولي أمر → nothing. The same rule feeds «كل الدروس», so the page cannot show more than this.
        // A project that has never saved a lesson has no tab yet: an empty list, not an error.
        let rows;
        try { rows = lessonsRows_(); } catch (e) { return { ok: true, today: today, lessons: [] }; }
        const list = rows.filter(x => {
            if (x.deleted && !b.withDeleted) return false;
            if (from && x.date < from) return false;
            if (to && x.date > to) return false;
            if (x.by === sess.username) return true;
            return lessonsSeesOther_(sess, x);
        }).map(x => ({
            id: x.id, svc: x.svc, cls: x.cls, date: x.date, title: x.title, text: x.text,
            files: lessonsFiles_(x.files), by: x.by, byName: x.byName, at: x.at,
            deleted: x.deleted, readonly: x.date < today, mine: x.by === sess.username,
        }));
        return { ok: true, today: today, lessons: list };
    }

    if (a === 'lessonTeachers') {
        // The oversight roster: every خادم this account may watch, with his family, the family's
        // stage and branch, and his own gender. Read only. A priest's bootstrap carries no user
        // list, so this is how his oversight screen gets names at all.
        const mayAll = sess.role === 'admin' || (!!sess.priest && (need(sess, 'prep') || need(sess, 'othersLessons')));
        if (!mayAll && !sess.leader) return { ok: true, teachers: [] };
        const out = [];
        try {
            // One class read for the whole roster: lessonsCls_ reads the classes table on every call,
            // and doing that per teacher turned a 60-row list into 60 full sheet reads.
            const clsMap = {};
            classesList().forEach(c => { clsMap[String(c.id)] = { id: String(c.id), name: String(c.name || ''), stage: String(c.stage || ''), sex: String(c.sex || '') }; });
            table(TAB.users).data.forEach(r => {
                if (!r[0]) return;
                const roleAr = String(r[2] || '');
                const lead = String(r[11] || '') === 'نعم';
                if (roleAr !== 'خادم' && !lead) return;
                if (String(r[5] || '') !== 'نشط') return;
                const fam = clsIdFromName(String(r[3] || '')) || '';
                const c = fam ? (clsMap[fam] || null) : null;
                const stage = String((c && c.stage) || r[12] || '');
                const sex = String((c && c.sex) || r[13] || '');
                if (!mayAll && sess.leader) {
                    if (String(stage) !== String(sess.leaderStage || '')) return;
                    if (String(sess.leaderStage || '') !== 'شباب' && String(sex) !== String(sess.leaderSex || '')) return;
                }
                out.push({ id: String(r[0]), name: String(r[1] || r[0]), fam: fam, stage: stage, sex: sex, g: String(r[15] || '') });
            });
        } catch (e) { return { ok: true, teachers: [] }; }
        return { ok: true, teachers: out };
    }

    if (a === 'lessonFams') {
        // The families this account may prepare for, and whether he may choose between them.
        let ids;
        if (sess.role === 'admin') ids = classesList().map(c => String(c.id));
        else if (sess.leader) ids = classesList().filter(c => lessonsCanPrepare_(sess, String(c.id))).map(c => String(c.id));
        else ids = lessonsFamsOf_(sess);
        const fams = ids.map(id => lessonsCls_(id)).filter(Boolean);
        return { ok: true, fams: fams, canPick: sess.role === 'admin' || !!sess.leader || fams.length > 1 };
    }

    if (a === 'prepPlan') {
        if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
        return prepRemindPlan(b.days);
    }

    if (a === 'lessonFile') {
        const mime = String(b.mime || '');
        if (!LESSONS_MIME.test(mime)) return { ok: false, error: 'bad_type' };
        let bytes;
        try { bytes = Utilities.base64Decode(String(b.data || '')); } catch (e) { return { ok: false, error: 'bad_data' }; }
        if (!bytes.length) return { ok: false, error: 'bad_data' };
        if (bytes.length > LESSONS_MAX_BYTES) return { ok: false, error: 'too_big' };
        if (!filesSniffOk_(mime, bytes)) return { ok: false, error: 'bad_type' };
        const name = String(b.name || 'file').replace(/[\\\/:*?"<>|\r\n]/g, '_').slice(0, 80) || 'file';
        const f = lessonsFolder_().createFile(Utilities.newBlob(bytes, mime, name));
        return { ok: true, file: { id: f.getId(), name: name, mime: mime, size: bytes.length } };
    }

    if (a === 'lessonFileGet') {
        const id = String(b.id || '');
        try {
            const bl = DriveApp.getFileById(id).getBlob();
            return { ok: true, name: bl.getName(), mime: bl.getContentType(), data: Utilities.base64Encode(bl.getBytes()) };
        } catch (e) { return { ok: false, error: 'file_missing' }; }
    }

    const lock = LockService.getScriptLock();
    try { lock.waitLock(800); } catch (eBusy) { return { ok: false, error: 'busy' }; }
    try {
        if (a === 'lessonAdd') {
            const svc = String(b.svc || '');
            const cls = String(b.cls || '');
            const date = String(b.date || '');
            const title = String(b.title || '').trim().slice(0, 120);
            const text = String(b.text || '').slice(0, 8000);
            if (!svc) return { ok: false, error: 'bad_service' };
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'bad_date' };
            if (date < lessonsToday_()) return { ok: false, error: 'past_date' };
            if (!title) return { ok: false, error: 'bad_title' };
            if (!lessonsCanPrepare_(sess, cls)) return { ok: false, error: 'no_permission' };
            const files = (b.files || []).slice(0, LESSONS_MAX_FILES);
            if ((b.files || []).length > LESSONS_MAX_FILES) return { ok: false, error: 'too_many_files' };
            // An admin may prepare a week on a teacher's behalf: the row is written under that teacher,
            // so it counts as his preparation and he sees it in his own list. Nobody else may do this.
            let byUser = sess.username;
            let byName = sess.name || sess.username;
            if (b.byUser && String(b.byUser) !== sess.username) {
                if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
                const tu = table(TAB.users).data.filter(r => String(r[0]) === String(b.byUser))[0];
                if (!tu) return { ok: false, error: 'no_user' };
                byUser = String(tu[0]);
                byName = String(tu[1] || tu[0]);
            }
            const forOther = byUser !== sess.username;
            // One lesson per service + family + date: the second save is an edit, not a duplicate.
            const dup = lessonsRows_().filter(x => !x.deleted && x.svc === svc && x.cls === cls && x.date === date)[0];
            if (dup && dup.by !== sess.username && sess.role !== 'admin') return { ok: false, error: 'taken' };
            const id = Utilities.getUuid();
            if (dup) {
                // An edit keeps the lesson's owner unless the admin is explicitly attributing it.
                const keepBy = forOther ? byUser : dup.by;
                const keepName = forOther ? byName : dup.byName;
                lessonsSheet_().getRange(dup.row, 5, 1, 6).setValues([[title, text, lessonsFilesStr_(files), keepBy, keepName, cairoNow('yyyy-MM-dd HH:mm')]]);
                try { auditLog(sess.username, 'تعديل تحضير درس', title + ' · ' + date + (forOther ? ' · باسم ' + byName : '')); } catch (e) {}
                return { ok: true, id: dup.id, edited: true };
            }
            lessonsSheet_().appendRow([id, svc, cls, date, title, text, lessonsFilesStr_(files), byUser, byName, cairoNow('yyyy-MM-dd HH:mm'), '']);
            try { auditLog(sess.username, 'تحضير درس', title + ' · ' + date + (forOther ? ' · باسم ' + byName : '')); } catch (e) {}
            return { ok: true, id: id };
        }

        const id = String(b.id || '');
        const x = lessonsRows_().filter(r => r.id === id)[0];
        if (!x) return { ok: false, error: 'not_found' };
        const owner = x.by === sess.username;
        // Delete/restore (his rule, 7 Dec): the teacher who wrote it, an admin anywhere, and an
        // أمين خدمة for the teachers inside his own stage+branch - the same rule that decides
        // which lessons he may see at all. Editing the text stays owner-or-admin.
        const canDelete = owner || sess.role === 'admin' || (!!sess.leader && lessonsSeesOther_(sess, x));
        if (a === 'lessonEdit' && !owner && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
        if ((a === 'lessonArchive' || a === 'lessonRestore') && !canDelete) return { ok: false, error: 'no_permission' };

        if (a === 'lessonEdit') {
            if (x.date < lessonsToday_()) return { ok: false, error: 'past_date' };
            const title = String(b.title || '').trim().slice(0, 120);
            if (!title) return { ok: false, error: 'bad_title' };
            const files = (b.files || []).slice(0, LESSONS_MAX_FILES);
            lessonsSheet_().getRange(x.row, 5, 1, 3).setValues([[title, String(b.text || '').slice(0, 8000), lessonsFilesStr_(files)]]);
            try { auditLog(sess.username, 'تعديل تحضير درس', title + ' · ' + x.date); } catch (e) {}
            return { ok: true };
        }

        if (a === 'lessonArchive' || a === 'lessonRestore') {
            const on = a === 'lessonArchive';
            lessonsSheet_().getRange(x.row, 11).setValue(on ? 'نعم' : '');
            try { auditLog(sess.username, on ? 'أرشفة درس' : 'استرجاع درس', x.title + ' · ' + x.date); } catch (e) {}
            return { ok: true };
        }
    } finally { try { lock.releaseLock(); } catch (e) {} }
    return { ok: false, error: 'unknown' };
}

/**
 * Daily sweep (install a time-driven trigger, once a day, early morning): a lesson whose date has
 * passed stops being editable and moves to المحذوفات. Soft: the row stays and can be restored.
 */
function lessonsSweep() {
    const today = lessonsToday_();
    const sh = lessonsSheet_();
    let moved = 0;
    lessonsRows_().forEach(x => {
        if (!x.deleted && x.date < today) { sh.getRange(x.row, 11).setValue('نعم'); moved++; }
    });
    return { ok: true, moved: moved };
}

// ===== Hourly reminder: «جهّز الدرس» =====
// Three moments per service date, each sent once (the ref dedupes, so an hourly trigger can never repeat):
//   w  : a week before, when that date has no lesson yet
//   d2 : two hours before the service, still nothing
//   d1 : one hour before the service, still nothing
// Recipients: the family's teachers and leaders who hold «تحضير الدروس». Admins are never spammed.
// Reads مواعيد الخدمة exactly as the app stores it (settings key famSched + svcExc + events), so a family
// with no schedule row simply gets nothing rather than a made-up time.

function prepSvcName_(id) {
    try { const hit = serviceTypesList().filter(s => String(s.id) === String(id))[0]; if (hit) return String(hit.name || id); } catch (e) {}
    return String(id);
}

function prepRecipients_(cls) {
    const out = [];
    try {
        const want = {};
        usersActive().forEach(u => { if (u.role === 'servant' && (u.leader || (u.perms || []).indexOf('prep') !== -1)) want[String(u.username)] = true; });
        (typeof remTeachers_ === 'function' ? remTeachers_(cls) : []).forEach(x => { if (want[String(x)]) out.push(String(x)); });
    } catch (e) {}
    return out;
}

function prepDue_(when) {
    // Pure: what the tick would send at this instant. Writes nothing.
    const date = Utilities.formatDate(when, 'Africa/Cairo', 'yyyy-MM-dd');
    const nowMin = hm_(Utilities.formatDate(when, 'Africa/Cairo', 'HH:mm'));
    const dow = Number(Utilities.formatDate(when, 'Africa/Cairo', 'u')) % 7;
    const inSeven = Utilities.formatDate(new Date(when.getTime() + 7 * 86400000), 'Africa/Cairo', 'yyyy-MM-dd');
    const fam = schedLoad_();
    const exc = excLoad_().concat(typeof evExc_ === 'function' ? evExc_() : []);
    let rows = [];
    try { rows = lessonsRows_().filter(x => !x.deleted); } catch (e) { rows = []; }
    const clsName = {};
    try { classesList().forEach(c => { clsName[String(c.id)] = String(c.name || ''); }); } catch (e) {}
    const out = [];
    Object.keys(fam).forEach(cid => {
        (fam[cid] || []).forEach(it => {
            const svc = String((it && it.svc) || '');
            const day = Number(it && it.day);
            const from = hm_(it && it.from);
            if (!svc || !(day >= 0 && day <= 6) || from < 0) return;
            if (day !== dow) return;
            const nm = clsName[cid] || cid;
            const has = d => rows.some(x => x.cls === cid && x.svc === svc && x.date === d);
            const add = (kind, d, title, text) => out.push({
                cls: cid, fam: nm, svc: svc, kind: kind, date: d, at: it.from,
                ref: 'prep:' + cid + ':' + svc + ':' + d + ':' + kind,
                title: title, text: text, to: prepRecipients_(cid),
            });
            // «فاضل أسبوع» lands at noon a week before the service, never at midnight: the tick runs
            // every hour and without a window the first tick after midnight would fire it.
            if (!has(inSeven) && !excHas_(exc, inSeven, svc, cid) && nowMin >= 720 && nowMin < 780) {
                add('w', inSeven, 'جهّز درس الأسبوع الجاي',
                    'خدمة ' + nm + ' · ' + prepSvcName_(svc) + ' الأسبوع الجاي الساعة ' + it.from + '. لسه مافيش درس محضّر — الإعدادات ← تحضير الدروس.');
            }
            if (!has(date) && !excHas_(exc, date, svc, cid)) {
                if (nowMin >= from - 120 && nowMin < from - 60) {
                    add('d2', date, 'الخدمة بعد ساعتين', 'خدمة ' + nm + ' الساعة ' + it.from + ' ولسه مافيش درس محضّر.');
                }
                if (nowMin >= from - 60 && nowMin < from) {
                    add('d1', date, 'الخدمة بعد ساعة', 'خدمة ' + nm + ' الساعة ' + it.from + ' ولسه مافيش درس محضّر.');
                }
            }
        });
    });
    return out;
}

/** The tick. Call it with dry=true (or from prepPlan) to see what it would send and write nothing. */
function prepRemindTick(dry) {
    const dryRun = dry === true;
    // The same hourly tick also moves yesterday's lessons to المحذوفات, so the archive needs no
    // trigger of its own and the two rules can never drift apart.
    if (!dryRun) { try { lessonsSweep(); } catch (e) {} }
    const list = prepDue_(new Date());
    let sent = 0, skipped = 0;
    list.forEach(x => {
        if (!x.to.length) { skipped++; Logger.log('SKIP no-recipient · ' + x.date + ' · ' + x.fam + ' · ' + x.kind); return; }
        if (dryRun) { Logger.log('WOULD · ' + x.date + ' · ' + x.fam + ' · ' + x.kind + ' · ' + x.to.length + ' recipients'); return; }
        try {
            const n = notify(x.to, 'prep', x.title, x.text, x.ref);
            sent += n;
            Logger.log('SENT ' + n + ' · ' + x.date + ' · ' + x.fam + ' · ' + x.kind);
        } catch (e) { Logger.log('ERR ' + x.date + ' · ' + x.fam + ' · ' + String(e)); }
    });
    // A time trigger never goes through handle(), so nothing flushed the in-memory queue: every lesson
    // reminder this tick queued was dropped when the execution ended. Write it out here.
    if (!dryRun) { try { notifQFlushMem_(); } catch (e) {} }
    Logger.log('prepRemindTick dry=' + dryRun + ' due=' + list.length + ' sent=' + sent + ' skipped=' + skipped);
    return {
        ok: true, dry: dryRun, due: list.length, sent: sent, skipped: skipped,
        items: list.map(x => ({ fam: x.fam, svc: x.svc, kind: x.kind, date: x.date, at: x.at, to: x.to.length })),
    };
}

/** Read-only plan: every reminder the hourly trigger would send over the next N days, with its moment. */
function prepRemindPlan(days) {
    const n = Math.max(1, Math.min(28, Number(days) || 7));
    const now = new Date();
    const nowMs = now.getTime();
    const nowTxt = Utilities.formatDate(now, 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    const fam = schedLoad_();
    const exc = excLoad_().concat(typeof evExc_ === 'function' ? evExc_() : []);
    let rows = [];
    try { rows = lessonsRows_().filter(x => !x.deleted); } catch (e) { rows = []; }
    const clsName = {};
    try { classesList().forEach(c => { clsName[String(c.id)] = String(c.name || ''); }); } catch (e) {}
    const out = [];
    // Recipients are read once per family, not once per family per day: the users tab is the
    // expensive read here and the answer cannot change inside one run.
    const recips = {};
    Object.keys(fam).forEach(cid => { recips[cid] = prepRecipients_(cid).length; });
    for (let i = 0; i <= n; i++) {
        const d0 = new Date(nowMs + i * 86400000);
        const date = Utilities.formatDate(d0, 'Africa/Cairo', 'yyyy-MM-dd');
        const dow = Number(Utilities.formatDate(d0, 'Africa/Cairo', 'u')) % 7;
        Object.keys(fam).forEach(cid => {
            (fam[cid] || []).forEach(it => {
                const svc = String((it && it.svc) || '');
                const day = Number(it && it.day);
                const from = hm_(it && it.from);
                if (!svc || !(day >= 0 && day <= 6) || from < 0 || day !== dow) return;
                if (excHas_(exc, date, svc, cid)) return; // service cancelled that day
                const base = new Date(date + 'T00:00:00+02:00').getTime();
                const fmt = ms => Utilities.formatDate(new Date(ms), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
                const moments = [
                    { kind: 'w', at: fmt(base - 7 * 86400000 + 12 * 3600000) },
                    { kind: 'd2', at: fmt(base + (from - 120) * 60000) },
                    { kind: 'd1', at: fmt(base + (from - 60) * 60000) },
                ].filter(m => m.at > nowTxt).map(m => m.kind + ' ' + m.at);
                out.push({
                    fam: clsName[cid] || cid, svc: svc, service: date + ' ' + it.from,
                    prepared: rows.some(x => x.cls === cid && x.svc === svc && x.date === date),
                    recipients: recips[cid] || 0, moments: moments,
                });
            });
        });
    }
    out.sort((a, b) => (a.service < b.service ? -1 : a.service > b.service ? 1 : 0));
    return { ok: true, now: nowTxt, days: n, items: out };
}

/** Install the hourly trigger. Not run until the lesson page is live and he says go. */
function installPrepTrigger() {
    ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'prepRemindTick') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('prepRemindTick').timeBased().everyHours(1).create();
    return { ok: true, installed: true, triggers: ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'prepRemindTick').length };
}
