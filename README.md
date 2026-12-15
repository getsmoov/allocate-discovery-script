# Allocate+ discovery script

`discovery-script.js` is the browser console script shown at [getsmoov.app/contribute](https://getsmoov.app/contribute) (copied from [Smoov](https://getsmoov.app)'s source).

Allocate+ and myTimetable systems built on it are set up a little differently at each university. A student runs this script once on their own timetable page so Smoov can see how that uni lays out enrolment and class data. That lets Smoov add import support or fix a broken import.

This is not the import script. To bring your classes into Smoov, use the import script at [getsmoov.app/import-script](https://getsmoov.app/import-script).

## How to run it

1. Log into your uni's Allocate+ or myTimetable page where your enrolled subjects show.
2. Open the browser console:
   - Chrome or Edge on Windows: press `F12`, then click **Console**.
   - Chrome or Edge on Mac: press `Cmd+Option+J`.
   - Safari: enable the Develop menu in settings, then press `Cmd+Option+C`.
3. Copy all of `discovery-script.js` and paste it into the console. Chrome may ask you to type `allow pasting` first.
4. Press Enter.
5. A pop-up confirms it worked and copies the report to your clipboard. If copying fails, a text box shows the report so you can copy it yourself.
6. Read the report, then paste it into the form at [getsmoov.app/contribute](https://getsmoov.app/contribute).

If the page is not an Allocate+ page, the script shows an alert and stops.

## What it reads

Everything is read from the page you are on and your uni's own timetable site:

- the timetable site's hostname, page title and page address (with anything after a `?` removed)
- the teaching periods listed
- your enrolled subject codes, names, campus and class types (lecture, tutorial, etc.)
- one sample class record from up to 4 subjects and the sections list for one subject, requested from your uni's own Allocate+ site with your existing login
- the full record for your first enrolled subject, with the fields below redacted
- the names of data fields
- your browser's user agent and platform (for debugging compatibility)
- the time you ran it

## What it redacts

Wherever these fields appear, the script replaces them with `"(redacted)"`:

- `student_code`
- `attendanceStudent`
- `first_name`
- `last_name`
- `email_address`
- `preferred_name`

These are the field names Smoov has seen Allocate+ use for your name, student number, email and preferred name. The script does not copy the session token in the page address (the `ss` parameter). It records only whether one is there, and removes the token's value if it turns up anywhere else in the report.

Redaction works by field name. Read the report before you paste it and delete anything you do not want to send.

## Network requests and storage

The script sends nothing to Smoov or any other site. Its only network requests go to your uni's own timetable site.

The report reaches Smoov only if you paste it into the form at [getsmoov.app/contribute](https://getsmoov.app/contribute). That form also asks for your name and email so Smoov can reply.

On the server, Smoov stores only an allowlisted, scrubbed copy of the report. The raw sample records are never stored.

## Issues

For issues or questions, open an issue on this repository, or email charlie@getsmoov.app.

## Licence

MIT (see `LICENSE`).
