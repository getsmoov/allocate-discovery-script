// ============================================================================
// Smoov: timetable discovery script
// ============================================================================
//
// INSTRUCTIONS:
//
// 1. Log into your university's Allocate+ / myTimetable / timetable system
// 2. Make sure you can see your enrolled subjects (the main timetable page)
// 3. Open the browser console:
//    - Chrome/Edge: Press F12 on Windows or Cmd+Option+J on Mac, click "Console"
//    - Firefox: Ctrl+Shift+K on Windows or Cmd+Option+K on Mac
//    - Safari: Enable Developer menu in Settings, then Cmd+Option+C
// 4. Copy this ENTIRE script and paste it into the console (type "allow pasting" first if Chrome asks)
// 5. Press Enter to run it
// 6. Keep the console open until a pop-up says the report is copied. In Firefox the report goes in
//    a box at the top of the page instead: click OK, then copy it with Ctrl+C / Cmd+C
// 7. Paste (Ctrl+V / Cmd+V) into the form at getsmoov.app/contribute
//
// WHAT THE REPORT CONTAINS:
// - which kind of timetable system the page looks like, and the site's address, if it belongs to a
//   uni Smoov knows
// - the page's address and the addresses it has loaded, with ids replaced, such as
//   /odd/rest/student/(id)/alerts?ss. Whatever comes after an = is left out
// - the names of the data fields on the page, in your first subject, in one teaching period, in
//   one entry of your enrolment by semester, in sample classes and in the sections list, with the
//   kind of value each one holds ("text", "number", "time"), never the value itself
// - teaching period names and class types, such as "Autumn 2027" or "Tutorial"
// - how your uni builds its codes. Your subject code becomes a pattern: 12345 is sent as 99999.
//   Common codes such as AUT, S1 or Tut1 are kept, and any other code becomes a pattern too
// - how many subjects you have, how many of each class type and how many classes are in each sample
// - whether the page's address has a session token (yes or no)
// - for a request that failed, what kind of failure it was
//
// WHAT IT LEAVES OUT:
// - The only words it copies are on the lists below. Any other word becomes "(other)", "(id)" or a
//   pattern of As and 9s, or is skipped. Numbers longer than two digits are hidden the same way, apart
//   from years and the counts above. So your student number, email, session token and subject codes
//   are left out, even on a page Smoov has never seen. Your name, your username and your subject
//   names are left out too, unless every word in them is also a timetable word, like Day or Summer.
//
// WHAT IT ASKS FOR:
// - On older Allocate+ pages it asks your uni's own timetable site for the classes of one class
//   type in up to 4 of your subjects, and for the sections list of your first subject. It uses your
//   student number, subject codes and session token to build those addresses, as the page does.
// - The script itself sends nothing to Smoov or any other site. The report only reaches Smoov
//   if you paste it into the form at getsmoov.app/contribute. You can read it first.
//
// ============================================================================

(async function(){
  // The console's copy() only exists while the script starts, so keep hold of it now
  var cp = typeof copy === 'function' ? copy : null;
  // In Firefox it stops working once the script has waited for an answer, without saying so.
  // Only Firefox has mozInnerScreenX, which still gives it away when it goes by another name
  var firefox = /Firefox\//.test(navigator.userAgent) || 'mozInnerScreenX' in window;

  // THE LISTS. Only these words are ever copied from the page.
  var words = function(list) { return new Set(list.split(' ')); };
  var FIELDS = words('absent academic act active activities activity address adjust alerts all allocate allocated allocation allocations allow allowed attendance auto availability available block blocked bookings building bundle callista campus capacity career class classes clash clashes clashing closed cluster code codes colour combo config constrained count course courses credit current data date dates day days default delivery department description detail details disabled display duration email enabled end enrolled enrollment enrollments enrolment enrolments error exam exams faculty first for free full given group groups has hidden hours id ids in index info is key keys label last level limit links list location locations locked message messages minutes mode modified multipart name notes number of offering offerings on online open optional options order ordinal part parts pattern period periods phone places preference preferences preferred prefs priority program read recorded ref room rooms seats section sections selectable selected sem semester semesters session settings show single size sort staff staffs start state status student students subject subjects sync surname teaching term text time times timetable timezone title total type types unit units unlocked url user username version visible wait waitlist week weeks workflow workflows year years zone');
  var ROUTES = words('absent academic act active activities activity address adjust alerts all allocate allocated allocation allocations allow allowed attendance auto availability available block blocked bookings building bundle callista campus capacity career class classes clash clashes clashing closed cluster code codes colour combo config constrained count course courses credit current data date dates day days default delivery department description detail details disabled display duration email enabled end enrolled enrollment enrollments enrolment enrolments error exam exams faculty first for free full given group groups has hidden hours id ids in index info is key keys label last level limit links list location locations locked message messages minutes mode modified multipart name notes number of offering offerings on online open optional options order ordinal part parts pattern period periods phone places preference preferences preferred prefs priority program read recorded ref room rooms seats section sections selectable selected sem semester semesters session settings show single size sort staff staffs start state status student students subject subjects sync surname teaching term text time times timetable timezone title total type types unit units unlocked url user username version visible wait waitlist week weeks workflow workflows year years zone allocateplus aplus api app apps aspx auth calendar celcat css dashboard employee estudent even files home htm html js json jsp login logout main mytimetable odd php planner portal psc psp public publish query registration rest scheduler search service services sm ss sso sws syllabus timetables timetabling view web');
  var TEXTS = words('activity and applied assessment autumn block bootcamp campus catchup class clinical clone compulsory computer computing consultation december delivery demonstration discussion drop exam face february field fieldwork first for full group half help holidays hybrid in intensive january july lab laboratory lec lecture lectorial live no non not november october of off on online optional other pass period placement practical practicum prac prerecorded public quarter real recorded recording rehearsal required research revision second self semester seminar september session simulation skills spring student studio study summer support teaching team term test the third time to trimester trip tut tutorial week weekend winter workshop year');
  var CODES = words('aut autumn bcp class clinical cmp cnr lab lec lecture lectorial olr online placement prac practical recording sem semester seminar session spd spr spring sum summer studio term trimester tut tutorial winter wks wrk workshop');
  var HOSTS = words('allocate allocateplus aplus app apps cas class classes cloud dev estudent my mytimetable mytimetablecloud portal prd prod publish star student students sws test timetable timetables timetabling uat web www');
  var DOMAINS = 'acu.edu.au adelaide.edu.au adelaideuni.edu.au anu.edu.au bond.edu.au canberra.edu.au cdu.edu.au cqu.edu.au csu.edu.au curtin.edu.au deakin.edu.au ecu.edu.au federation.edu.au flinders.edu.au griffith.edu.au jcu.edu.au latrobe.edu.au monash.edu monash.edu.au mq.edu.au murdoch.edu.au myvu.edu.au nd.edu.au newcastle.edu.au notredame.edu.au qut.edu.au rmit.edu.au rmit.edu.vn scu.edu.au swin.edu.au swinburne.edu.au sydney.edu.au torrens.edu.au une.edu.au unimelb.edu.au unisa.edu.au unisc.edu.au unisq.edu.au unsw.edu.au unswcollege.edu.au uow.edu.au uq.edu.au usc.edu.au usq.edu.au usyd.edu.au utas.edu.au uts.edu.au uwa.edu.au vu.edu.au westernsydney.edu.au wsu.edu.au allocate-cloud.com allocate-cloud.com.au allocate.plus'.split(' ');

  function allWords(text, allowed) {
    if (/^ | $| {2}/.test(text)) return false;
    var parts = text.split(/[ _.-]+/).filter(Boolean);
    // Each part is a listed word itself (eStudent) or listed words run together (dayOfWeek).
    // A to Z only: some lookalike letters turn into plain ones in lower case.
    return parts.length > 0 && parts.length <= 6 && parts.every(function(part) {
      return /^[A-Za-z]+$/.test(part) && (allowed.has(part.toLowerCase()) ||
        part.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(' ').every(function(p) { return allowed.has(p); }));
    });
  }

  // A data field's name, if every word in it is on the list
  function safeName(v) {
    return typeof v === 'string' && v.length <= 60 && allWords(v, FIELDS) ? v : null;
  }

  // A teaching period's name or a class type: one word that isn't on the list hides all of it
  function safeText(v) {
    if (typeof v !== 'string' || v.length > 80 || !/^[A-Za-z0-9 ,*()/&+:_-]+$/.test(v)) return '(other)';
    var parts = v.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    if (parts.length === 0 || parts.length > 8) return '(other)';
    var numbers = 0, years = 0;
    for (var i = 0; i < parts.length; i++) {
      if (TEXTS.has(parts[i])) continue;
      if (/^20[2-3]\d$/.test(parts[i]) && ++years === 1) continue;
      if (/^\d{1,2}$/.test(parts[i]) && i > 0 && TEXTS.has(parts[i - 1]) && ++numbers === 1) continue;
      return '(other)';
    }
    return v;
  }

  function pattern(v) {
    return String(v).slice(0, 24).replace(/\d/g, '9').replace(/[a-z]/gi, 'A').replace(/[^A9 _.|/-]/g, '?');
  }

  // A code on the list (AUT, S1, Tut01) or a single digit, else its pattern: A for a letter, 9 for
  // a digit. Only the first numbered part keeps its number.
  function safeCode(v) {
    if (typeof v !== 'string' && typeof v !== 'number') return '?';
    if (/^\d$/.test(String(v))) return String(v);
    var numbered = false;
    return String(v).slice(0, 24).split(/([ _.|/-])/).map(function(part) {
      var known = /^([A-Za-z]{2,})\d{0,2}$/.exec(part);
      if ((known && CODES.has(known[1].toLowerCase())) || /^([STQHPWX]\d|\dH|S[12]C)$/.test(part)) {
        if (!/\d/.test(part)) return part;
        if (!numbered) return (numbered = true, part);
      }
      return pattern(part);
    }).join('');
  }

  // The site's address if it is a uni's, e.g. mytimetable.uts.edu.au
  function safeHost(v) {
    var host = typeof v === 'string' && v.length <= 120 ? v.toLowerCase() : '';
    var domain = DOMAINS.find(function(d) { return host === d || host.endsWith('.' + d); });
    if (!domain) {
      var end = /\.(edu\.au|ac\.nz|com\.au|edu|com)$/.exec(host);
      return '(other)' + (end ? end[0] : '');
    }
    if (host === domain) return domain;
    return host.slice(0, -domain.length - 1).split('.').slice(-4).map(function(label) {
      var parts = label.split('-');
      return parts.length <= 3 && parts.every(function(p) { return HOSTS.has(p.replace(/\d{1,2}$/, '')); }) ? label : '(other)';
    }).join('.') + '.' + domain;
  }

  // An address as its shape, e.g. /odd-student/rest/student/(id)/scheduler/timetable?ss
  function safeRoute(v) {
    if (typeof v !== 'string' || v === '') return null;
    var address = v.slice(0, 2048).replace(/^[a-z]{2,12}:\/\/[^/?#]*/i, '').split('#')[0];
    var at = address.indexOf('?');
    var segments = (at < 0 ? address : address.slice(0, at)).split('/');
    var person = false;
    var path = segments.slice(0, 14).map(function(raw) {
      var segment = raw.split(';')[0];
      if (segment === '') return '';
      // The part after /student/, /user/, /name/ and the like is always hidden, whatever it says
      var afterPerson = person;
      person = /^(student|user|username|people|person|profile|account|member|staff|employee|name|surname|email|id|code|key|ref)s?$/i.test(segment);
      return !afterPerson && segment.length <= 60 && (/^v\d$/.test(segment) || allWords(segment, ROUTES)) ? segment : '(id)';
    });
    if (segments.length > 14) path.push('(more)');
    var names = new Set();
    if (at >= 0) {
      address.slice(at + 1).split('&').slice(0, 12).forEach(function(pair) {
        var name = pair.split('=')[0];
        if (name) names.add(name.length <= 60 && allWords(name, ROUTES) ? name : '(other)');
      });
    }
    var out = path.join('/');
    return (out.charAt(0) === '/' ? out : '/' + out) + (names.size > 0 ? '?' + Array.from(names).join('&') : '');
  }

  // What kind of thing a value is, never the value
  function kind(v) {
    if (v === null) return 'null';
    if (typeof v === 'number' || typeof v === 'boolean') return typeof v;
    if (typeof v !== 'string') return 'other';
    if (v === '') return 'empty';
    if (v.length > 200) return 'text';
    if (/^[01]{10,}$/.test(v)) return 'week-bits';
    if (/^\d+$/.test(v)) return 'digits';
    if (/^\d{1,2}:\d\d$/.test(v)) return 'time';
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(v)) return 'date';
    if (/^\d{4}-\d\d-\d\d/.test(v)) return 'date-iso';
    if (/^(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?$/i.test(v)) return 'day-name';
    return 'text';
  }

  function merge(a, b) {
    if (a === undefined) return b;
    if (typeof a === 'string' && typeof b === 'string') return Array.from(new Set(a.split('|').concat(b.split('|')))).sort().join('|');
    if (typeof a === 'string') return b;
    if (typeof b === 'string') return a;
    if (Array.isArray(a) && Array.isArray(b)) return [merge(a[0], b[0])];
    if (Array.isArray(a) || Array.isArray(b)) return a;
    var out = Object.assign({}, a);
    Object.keys(b).forEach(function(k) { out[k] = merge(out[k], b[k]); });
    return out;
  }

  // Field names and kinds, for at most 2000 objects, so a huge page can't hang it
  function shapeOf(value, depth) {
    var nodes = 2000;
    function walk(v, d) {
      if (v === null || typeof v !== 'object') return kind(v);
      if (d <= 0 || --nodes < 0) return 'more';
      if (Array.isArray(v)) {
        var item;
        for (var i = 0; i < v.length && i < 5; i++) item = merge(item, walk(v[i], d - 1));
        return [item === undefined ? 'empty' : item];
      }
      var out = {}, others = 0, keys = Object.keys(v).slice(0, 300);
      for (var k = 0; k < keys.length; k++) {
        var name = safeName(keys[k]);
        if (!name && ++others > 5) continue;
        var inner;
        // A field can refuse to be read; the rest of the page still counts
        try { inner = v[keys[k]]; } catch (err) { inner = undefined; }
        out[name || '(other)'] = merge(out[name || '(other)'], walk(inner, d - 1));
      }
      return Object.keys(out).length > 0 ? out : 'no-fields';
    }
    return walk(value, depth);
  }

  function safeCount(n) { return n <= 999 ? n : undefined; }

  try {
    var page = typeof data !== 'undefined' && data && typeof data === 'object' ? data : null;
    var student = page && page.student && typeof page.student === 'object' ? page.student : null;
    var e = student && student.student_enrolment && typeof student.student_enrolment === 'object' ? student.student_enrolment : null;
    // Sent back to the uni's site exactly as the page has it
    var ss = (/[?&]ss=([^&]*)/.exec(location.search) || [])[1] || '';

    // 1. The shape of the addresses this page has loaded from its own site (pictures, styles and
    // scripts left out). This reads the browser's own list and asks for nothing.
    var routes = new Set();
    var loaded = typeof performance !== 'undefined' && performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
    for (var r = 0; r < loaded.length && r < 2000 && routes.size < 60; r++) {
      var address = String(loaded[r].name).slice(0, 2048);
      if (address.indexOf(location.origin + '/') !== 0) continue;
      if (/\.(js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|woff2?|ttf)$/i.test(address.split(/[?#;]/)[0])) continue;
      routes.add(safeRoute(address));
    }
    routes = Array.from(routes);
    var scheduler = routes.some(function(a) { return /\/rest\/student\/\(id\)\/scheduler(\/|$)/.test(a); });

    var report = {
      _smoovDiscovery: true,
      _version: 5,
      system: e ? 'allocate-classic' : scheduler ? 'allocate-scheduler' : 'unknown',
      university: { hostname: safeHost(location.hostname) },
      page: safeRoute(location.pathname + location.search),
      hasSsParam: ss !== '',
      routes: routes,
      shapes: {}
    };
    if (page) report.shapes.page = shapeOf(page, 2);

    // 2. Teaching periods the page lists: known names and codes only
    var periods = page && page.semesters && typeof page.semesters === 'object' ? Object.keys(page.semesters).slice(0, 50) : [];
    if (periods.length > 0) {
      report.shapes.semester = shapeOf(page.semesters[periods[0]], 3);
      report.globalSemesters = periods.map(function(k) { return { code: safeCode(k), name: safeText((page.semesters[k] || {}).description) }; });
    }

    if (e) {
      // 3. Your enrolment: how its keys are built, and counts of class types
      var keys = Object.keys(e);
      var count = function(k, c) { return k.split(c).length - 1; };
      var same = function(c) { return keys.every(function(k) { return count(k, c) === count(keys[0], c); }); };
      var separator = keys.length > 0 && same('-') && count(keys[0], '-') > 0 && (count(keys[0], '_') === 0 || !same('_')) ? '-' : '_';
      var segments = {}, periodNames = new Map(), types = {}, groupCodes = new Set();
      keys.slice(0, 30).forEach(function(k) {
        k.split(separator).slice(0, 12).forEach(function(part, i) {
          var list = segments['pos_' + i] = segments['pos_' + i] || [];
          // The first part is the subject code, so it is always a pattern
          var code = i === 0 ? pattern(part) : safeCode(part);
          if (list.indexOf(code) === -1) list.push(code);
        });
        var sub = e[k] || {};
        if (sub.semester) periodNames.set(sub.semester, { code: safeCode(sub.semester), name: safeText(sub.semester_description) });
        var groups = sub.groups || {};
        Object.keys(groups).slice(0, 30).forEach(function(g) {
          var type = safeText((groups[g] || {}).description);
          types[type] = (types[type] || 0) + 1;
          if (groupCodes.size < 60) groupCodes.add(safeCode((groups[g] || {}).activity_group_code || g));
        });
      });
      report.semesterDescriptions = Array.from(periodNames.values());
      report.activityTypeSummary = types;
      report.enrollment = {
        totalSubjects: safeCount(keys.length),
        keySeparator: separator,
        keySegmentPattern: Object.keys(segments).join(separator),
        segmentsByPosition: segments,
        groupCodes: Array.from(groupCodes)
      };
      if (keys.length > 0) report.shapes.subject = shapeOf(e[keys[0]], 7);
      var bySem = student.student_enrolment_sem;
      var semKeys = bySem && typeof bySem === 'object' ? Object.keys(bySem) : [];
      if (semKeys.length > 0) report.shapes.enrolmentSem = shapeOf(bySem[semKeys[0]], 3);

      // 4. Ask your uni's site for sample classes: up to 4 subjects, a different class type each time
      var seg = location.pathname.split('/')[1] || '';
      var root = seg && !/^(student|timetable|rest)$/.test(seg) ? '/' + seg : '';
      var base = location.origin + root + '/rest/student/' + student.student_code;
      var ask = async function(path) {
        var resp;
        try { resp = await fetch(base + path + '?ss=' + ss); } catch (err) { return { failed: 'network' }; }
        if (resp.status >= 400) return { failed: 'http-' + resp.status };
        try { return { answer: await resp.json() }; } catch (err) { return { failed: 'not-json' }; }
      };
      var samples = [], seenTypes = new Set();
      // Without a student number there is no address to ask
      var known = student.student_code !== undefined && student.student_code !== null && student.student_code !== '';
      for (var s = 0; known && s < keys.length && samples.length < 4; s++) {
        var subject = e[keys[s]] || {};
        var codes = Object.keys(subject.groups || {});
        if (codes.length === 0) continue;
        var typeOf = function(g) { return String((subject.groups[g] || {}).description || '').toLowerCase(); };
        var pick = codes.find(function(g) { return !seenTypes.has(typeOf(g)); }) || codes[0];
        seenTypes.add(typeOf(pick));
        var got = await ask('/subject/' + keys[s] + '/group/' + pick + '/activities/');
        var sample = { type: safeText((subject.groups[pick] || {}).description), group: safeCode(pick) };
        if (got.failed) sample.failed = got.failed;
        else {
          sample.totalActivities = safeCount(Object.keys(got.answer || {}).length);
          report.shapes.activities = merge(report.shapes.activities, shapeOf(got.answer, 7));
        }
        samples.push(sample);
      }
      report.apiSamples = samples;

      // 5. The sections list of the first subject
      if (known && keys.length > 0) {
        var sections = await ask('/subject/' + keys[0] + '/sections/');
        if (!sections.failed) report.shapes.sections = shapeOf(sections.answer, 7);
      }
    }

    var json = JSON.stringify(report, null, 2);
    var copied = false, box = null;
    try { if (cp && !firefox) { cp(json); copied = true; } } catch(e1){void e1;}
    if (!copied) {
      // No copy() that works by now in this browser's console: put the report in a box to copy by hand. A click in it selects everything again
      var last = document.getElementById('smoov-report');
      if (last) last.remove();
      box = document.createElement('textarea');
      box.id = 'smoov-report'; box.value = json; box.readOnly = true;
      box.onclick = box.onfocus = function() { box.select(); };
      box.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:40%;z-index:2147483647;box-sizing:border-box;margin:0;padding:12px;background:#fff;color:#000;border:3px solid #000;font:13px/1.4 monospace;opacity:1;display:block;visibility:visible';
      document.body.appendChild(box); box.focus(); box.select();
    }

    var msg = copied ? 'Smoov discovery report copied to clipboard!\n\n' : 'Your discovery report is ready to copy. Click OK, then copy the text in the box at the top of the page (Ctrl+C or Cmd+C).\n\n';
    if (e) {
      msg += 'Subjects found: ' + keys.length + '\n';
      msg += 'Class types: ' + Object.keys(types).join(', ') + '\n\n';
    } else {
      msg += 'This page has no Allocate+ enrolment that the script can read, so the report only has the shape of the page. If this isn\'t your timetable page, open that and run the script again.\n\n';
    }
    msg += 'Paste it into the form at getsmoov.app/contribute.';
    alert(msg);
    if (box) { box.focus(); box.select(); }
  } catch (err) {
    alert('Discovery script failed: ' + err.message + '\nMake sure you are on your timetable page (not the login page).');
    console.error('Smoov discovery error:', err);
  }
})();
