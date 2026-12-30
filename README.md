# Allocate+ discovery script

`discovery-script.js` is the browser console script shown at [getsmoov.app/contribute](https://getsmoov.app/contribute) (copied from [Smoov](https://getsmoov.app)'s source).

Allocate+ and myTimetable systems are set up a little differently at each university. A student runs this script once on their own timetable page so Smoov can see how that uni's page is built. That lets Smoov add import support or fix a broken import.

This is not the import script. To bring your classes into Smoov, use the import script at [getsmoov.app/import-script](https://getsmoov.app/import-script).

## How to run it

1. Log into your uni's timetable page where your enrolled subjects show.
2. Open the browser console:
   - Chrome or Edge on Windows: press `F12`, then click **Console**.
   - Chrome or Edge on Mac: press `Cmd+Option+J`.
   - Firefox: press `Ctrl+Shift+K` on Windows or `Cmd+Option+K` on Mac.
   - Safari: enable the Develop menu in settings, then press `Cmd+Option+C`.
3. Copy all of `discovery-script.js` and paste it into the console. Chrome may ask you to type `allow pasting` first.
4. Press Enter.
5. Keep the console open until a pop-up says the report is copied. In Firefox the report goes in a box at the top of the page instead: click OK, then copy it with `Ctrl+C` or `Cmd+C`.
6. Paste it into the form at [getsmoov.app/contribute](https://getsmoov.app/contribute). You can read it first.

## What the report contains

- which kind of timetable system the page looks like, and the site's address, if it belongs to a uni Smoov knows
- the page's address and the addresses it has loaded, with ids replaced: `/odd/rest/student/(id)/alerts?ss`
- the names of data fields (on the page, in your first subject, in one teaching period, in one entry of your enrolment by semester, in sample classes and in the sections list), with the kind of value each one holds (`text`, `number`, `time`), never the value
- teaching period names and class types, such as `Autumn 2027` or `Tutorial`
- how your uni builds its codes: your subject code is sent as a pattern (`12345` as `99999`), common codes such as `AUT`, `S1` or `Tut1` are kept, and any other code becomes a pattern too
- how many subjects you have, how many of each class type, and how many classes are in each sample
- whether the page's address has a session token (yes or no)
- for a request that failed, what kind of failure it was

## What it leaves out

The only words the script copies are on the fixed lists at the top of its code. Any other word becomes `(other)`, `(id)` or a pattern of As and 9s, or is skipped. Numbers longer than two digits are hidden the same way, apart from years and the counts above. So your student number, email, session token and subject codes are left out. Your name, your username and your subject names are left out too, unless every word in them is also a timetable word, like Day or Summer.

Smoov's form and server apply the same lists again to whatever is pasted.

## Network requests and storage

The script sends nothing to Smoov or any other site. On older Allocate+ pages it asks your uni's own timetable site, with your existing login, for the classes of one class type in up to 4 of your subjects and the sections list of your first subject. On other pages it makes no requests.

The report reaches Smoov only if you paste it into the form at [getsmoov.app/contribute](https://getsmoov.app/contribute). That form also asks for your name and email, which Smoov stores with the report so it can reply.

## Issues

For issues or questions, open an issue on this repository, or email charlie@getsmoov.app.

## Licence

MIT (see `LICENSE`).
