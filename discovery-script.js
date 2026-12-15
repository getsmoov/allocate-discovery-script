// ============================================================================
// Smoov: Allocate+ Discovery Script
// ============================================================================
//
// INSTRUCTIONS:
//
// 1. Log into your university's Allocate+ / myTimetable / timetable system
// 2. Make sure you can see your enrolled subjects (the main timetable page)
// 3. Open the browser console:
//    - Chrome/Edge: Press F12 on Windows or Cmd+Option+J on Mac, click "Console"
//    - Safari: Enable Developer menu in Settings, then Cmd+Option+C
// 4. Copy this ENTIRE script and paste it into the console (type "allow pasting" first if Chrome asks)
// 5. Press Enter to run it
// 6. A pop-up confirms it worked and copies the report to your clipboard
// 7. Paste (Ctrl+V / Cmd+V) into the form at getsmoov.app/contribute
//
// WHAT THIS DOES:
// - Reads your enrolled subject codes and class types (lectures, tutorials, etc.)
// - Tests API calls to verify the timetable data format
// - In the records it copies, replaces any field named student_code, attendanceStudent, first_name,
//   last_name, email_address or preferred_name with "(redacted)". Those are the field names Smoov
//   has seen Allocate+ use for your student number, name and email. Fields with other names are kept.
// - The report includes:
//   - the timetable site's address and the page title and address (without anything after a ?)
//   - your browser type and platform, for debugging compatibility issues
//   - the teaching periods listed
//   - your enrolled subjects: codes, names, teaching period, campus and class types
//   - the full record for your first subject and the sections list for that subject
//   - one sample class for each of up to 4 subjects
//   - the names of the data fields, and how many enrolment entries there are
//   - whether the page address has a session token, and the time you ran it
//   Records are copied with those fields redacted. Read the report before you paste it, and
//   delete anything you don't want to send.
// - Does NOT copy your login session token (it only notes whether the page has one)
// - The script itself sends nothing to Smoov or any other site. The report only reaches Smoov
//   if you paste it into the form at getsmoov.app/contribute
//
// ============================================================================

(async function(){
  // The console's copy() only exists while the script starts, so keep hold of it now
  var cp = typeof copy === 'function' ? copy : null;
  try {
    if (typeof data === 'undefined' || !data.student) {
      alert('This does not appear to be an Allocate+ page. Make sure you are on your timetable page and try again.');
      return;
    }

    var PII_KEYS = [
      'attendanceStudent', 'student_code', 'first_name', 'last_name',
      'email_address', 'preferred_name'
    ];

    function stripPII(obj) {
      if (!obj || typeof obj !== 'object') return obj;
      if (Array.isArray(obj)) return obj.map(stripPII);
      var clean = {};
      for (var k in obj) {
        if (!obj.hasOwnProperty(k)) continue;
        if (PII_KEYS.indexOf(k) !== -1) { clean[k] = '(redacted)'; continue; }
        clean[k] = (typeof obj[k] === 'object' && obj[k] !== null) ? stripPII(obj[k]) : obj[k];
      }
      return clean;
    }

    var sc = data.student.student_code;
    var e = data.student.student_enrolment;
    var ss = new URLSearchParams(location.search).get('ss') || '';
    var seg = location.pathname.split('/')[1] || '';
    var root = seg && !/^(student|timetable|rest)$/.test(seg) ? '/' + seg : '';
    var base = location.origin + root + '/rest/student/' + sc;

    // 1. Capture global semesters object (lists all available semesters for this uni)
    var globalSemesters = null;
    if (data.semesters) {
      try {
        globalSemesters = {};
        for (var semKey in data.semesters) {
          if (!data.semesters.hasOwnProperty(semKey)) continue;
          var sem = data.semesters[semKey];
          globalSemesters[semKey] = {
            semesterId: sem.semesterId || null,
            displayOrder: sem.displayOrder || null,
            description: sem.description || null,
            displayMode: sem.displayMode || null
          };
        }
      } catch (err) { globalSemesters = { error: err.message }; }
    }

    // 2. Collect all enrolment keys and parse structure
    var keys = Object.keys(e);
    var segmentsByPosition = {};
    var subjects = [];
    var allActivityTypes = {};
    var semesterDescriptions = {};

    // Detect key separator: check if underscore count is consistent across all keys
    var keySeparator = '_';
    if (keys.length > 1) {
      var underscoreCounts = keys.map(function(k) { return (k.match(/_/g) || []).length; });
      var dashCounts = keys.map(function(k) { return (k.match(/-/g) || []).length; });
      var ucConsistent = underscoreCounts.every(function(c) { return c === underscoreCounts[0]; });
      var dcConsistent = dashCounts.every(function(c) { return c === dashCounts[0]; });
      if (dcConsistent && dashCounts[0] > 0 && (underscoreCounts[0] === 0 || !ucConsistent)) keySeparator = '-';
    }

    for (var i = 0; i < keys.length; i++) {
      var sk = keys[i];
      var sub = e[sk];
      var parts = sk.split(keySeparator);

      for (var p = 0; p < parts.length; p++) {
        if (!segmentsByPosition['pos_' + p]) segmentsByPosition['pos_' + p] = [];
        if (segmentsByPosition['pos_' + p].indexOf(parts[p]) === -1) {
          segmentsByPosition['pos_' + p].push(parts[p]);
        }
      }

      if (sub.semester && sub.semester_description) {
        semesterDescriptions[sub.semester] = sub.semester_description;
      }

      var groupCodes = Object.keys(sub.groups || {});
      var activityTypes = [];
      for (var g = 0; g < groupCodes.length; g++) {
        var gr = sub.groups[groupCodes[g]];
        var desc = gr.description || 'Unknown';
        activityTypes.push({
          groupCode: gr.activity_group_code,
          description: desc
        });
        allActivityTypes[desc] = (allActivityTypes[desc] || 0) + 1;
      }

      subjects.push({
        enrollmentKey: sk,
        callistaCode: sub.callista_code || null,
        displayCode: sub.display_subject_code || null,
        description: sub.description || null,
        semester: sub.semester || null,
        semesterDescription: sub.semester_description || null,
        campus: sub.campus || null,
        campusDescription: sub.campus_description || null,
        groupCount: groupCodes.length,
        activityTypes: activityTypes,
        rawSubjectKeys: Object.keys(sub)
      });
    }

    // 3. Sample API calls: activities from up to 4 subjects, sampling different group types
    var samples = [];
    var sampled = 0;
    var seenGroupTypes = {};
    for (var s = 0; s < keys.length && sampled < 4; s++) {
      var sampleKey = keys[s];
      var sampleSub = e[sampleKey];
      var sampleGroups = Object.keys(sampleSub.groups || {});
      if (sampleGroups.length === 0) continue;

      // Pick a group we haven't sampled yet if possible
      var groupToSample = sampleGroups[0];
      for (var gi = 0; gi < sampleGroups.length; gi++) {
        var gDesc = (sampleSub.groups[sampleGroups[gi]].description || '').toLowerCase();
        if (!seenGroupTypes[gDesc]) {
          groupToSample = sampleGroups[gi];
          seenGroupTypes[gDesc] = true;
          break;
        }
      }

      try {
        var resp = await fetch(base + '/subject/' + sampleKey + '/group/' + groupToSample + '/activities/?ss=' + ss);
        var acts = await resp.json();
        var actKeys = Object.keys(acts);
        samples.push({
          subject: sampleKey,
          group: groupToSample,
          totalActivities: actKeys.length,
          sampleActivity: actKeys.length > 0 ? stripPII(acts[actKeys[0]]) : null,
          activityKeys: actKeys.length > 0 ? Object.keys(acts[actKeys[0]]) : []
        });
        sampled++;
      } catch (err) {
        samples.push({ subject: sampleKey, group: groupToSample, error: err.message });
        sampled++;
      }
    }

    // 4. Probe for sections on first subject
    var sectionProbe = null;
    if (keys.length > 0) {
      try {
        var secResp = await fetch(base + '/subject/' + keys[0] + '/sections/?ss=' + ss);
        var secData = await secResp.json();
        sectionProbe = stripPII(secData);
      } catch (secErr) {
        sectionProbe = { error: secErr.message };
      }
    }

    // 5. Grab top-level data shape (keys only, no PII)
    var dataShape = {
      topLevelKeys: Object.keys(data),
      studentKeys: Object.keys(data.student),
      hasAllocatePrefs: typeof data.student.preferences !== 'undefined',
      hasTimetable: typeof data.student.student_timetable !== 'undefined',
      hasEnrolmentSem: typeof data.student.student_enrolment_sem !== 'undefined'
    };

    // 6. Capture student_enrolment_sem shape if present
    var enrolmentSemShape = null;
    if (dataShape.hasEnrolmentSem && data.student.student_enrolment_sem) {
      try {
        var esKeys = Object.keys(data.student.student_enrolment_sem);
        var firstEntry = esKeys.length > 0 ? data.student.student_enrolment_sem[esKeys[0]] : null;
        enrolmentSemShape = {
          keys: esKeys.slice(0, 5),
          totalEntries: esKeys.length,
          firstEntryShape: firstEntry ? stripPII({ sampleKeys: Object.keys(firstEntry) }) : null
        };
      } catch (esErr) { enrolmentSemShape = { error: esErr.message }; }
    }

    // 7. Raw subject sample (first subject, PII-stripped)
    var rawSubjectSample = null;
    if (keys.length > 0) {
      try {
        rawSubjectSample = stripPII(e[keys[0]]);
      } catch (rErr) { rawSubjectSample = { error: rErr.message }; }
    }

    // 8. Build report
    var report = {
      _smoovDiscovery: true,
      _version: 4,
      university: {
        hostname: location.hostname,
        origin: location.origin,
        pageTitle: document.title,
        pageUrl: location.href.split('?')[0]
      },
      browser: {
        userAgent: navigator.userAgent,
        platform: navigator.platform
      },
      dataShape: dataShape,
      enrolmentSemShape: enrolmentSemShape,
      globalSemesters: globalSemesters,
      semesterDescriptions: semesterDescriptions,
      enrollment: {
        totalSubjects: keys.length,
        enrollmentKeys: keys,
        keySeparator: keySeparator,
        keySegmentPattern: keys.length > 0 ? keys[0].split(keySeparator).map(function(_, i) { return 'pos_' + i; }).join(keySeparator) : null,
        segmentsByPosition: segmentsByPosition,
        sampleKeyBreakdown: keys.length > 0 ? (function() {
          var k = keys[0]; var parts = k.split(keySeparator);
          var breakdown = {};
          for (var i = 0; i < parts.length; i++) breakdown['pos_' + i] = parts[i];
          breakdown._raw = k;
          return breakdown;
        })() : null
      },
      subjects: subjects,
      activityTypeSummary: allActivityTypes,
      apiSamples: samples,
      sectionProbe: sectionProbe,
      rawSubjectSample: rawSubjectSample,
      hasSsParam: ss !== '',
      collectedAt: new Date().toISOString()
    };

    var json = JSON.stringify(report, null, 2);
    // In case the page echoed the token back under another name (8+ characters, so a short value can't break the JSON)
    if (ss.length >= 8) json = json.split(ss).join('');
    var copied = false;
    try { if (cp) { cp(json); copied = true; } } catch(e1){void e1;}
    if (!copied) {
      try { await navigator.clipboard.writeText(json); copied = true; } catch(e2){void e2;}
    }
    if (!copied) {
      var ta = document.createElement('textarea');
      ta.value = json; ta.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:50%;z-index:999999;font:12px monospace';
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { if (document.execCommand('copy')) { copied = true; ta.remove(); } } catch(e3){void e3;}
    }

    var semList = Object.keys(semesterDescriptions);
    var msg = copied ? 'Smoov Discovery Report copied to clipboard!\n\n' : 'Could not copy automatically. Select all the text in the box and copy it yourself.\n\n';
    msg += 'University: ' + location.hostname + '\n';
    msg += 'Subjects found: ' + keys.length + '\n';
    msg += 'Semesters: ' + (semList.length > 0 ? semList.map(function(k) { return k + ' (' + semesterDescriptions[k] + ')'; }).join(', ') : 'unknown') + '\n';
    msg += 'Activity types: ' + Object.keys(allActivityTypes).join(', ') + '\n\n';
    msg += 'Paste it into the form at getsmoov.app/contribute.';
    alert(msg);
  } catch (err) {
    alert('Discovery script failed: ' + err.message + '\nMake sure you are on your Allocate+ timetable page (not the login page).');
    console.error('Smoov discovery error:', err);
  }
})();
