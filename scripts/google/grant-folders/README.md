# Grant folders and the grants calendar

When a grant turns Viable in the dashboard (Fundraising, Grants), this script
makes a Google Drive folder for it from our templates, filled in with what the
dashboard knows. It also keeps one Google Calendar of deadlines, team dates and
open checklist steps.

It is one standalone Apps Script project, "LSP Grant Folders", in the shared
Google account. It runs every 10 minutes and talks to the website only through
the `grants-sync` function.

| Piece | Where |
| --- | --- |
| Tables, triggers, functions | `supabase/migrations/20261227000000_grant_folders_and_dates.sql` |
| Website side | `supabase/functions/grants-sync` |
| Google side | `Code.gs` and `appsscript.json` in this folder |
| Dashboard | `GrantFolder.svelte`, `KeyDates.svelte`, `FundraisingCalendarTab.svelte` |

## Change what a new folder contains

Edit the files in Drive, in "LSP Grant Folders", "Templates". No code change is
needed. Every file and empty subfolder there is copied into each new folder.
Folders that already exist do not change.

Words in double braces are filled in, in Google Docs and Sheets:

`{{FUNDER}}` `{{SHORT_NAME}}` `{{OWNER}}` `{{STAGE}}` `{{ASK}}` `{{TYPICAL}}`
`{{NEXT_DEADLINE}}` `{{DEADLINES}}` `{{PROCESS}}` `{{FIT}}` `{{GIVING}}`
`{{PEOPLE}}` `{{CONTACT}}` `{{AREAS}}` `{{WEBSITE}}` `{{NEXT_STEP}}` `{{FOLDER}}`

Two more work only in a Doc, each on a line of its own: `{{DATES}}` and
`{{CHECKLIST}}` become bulleted lists.

In the checklist file, keep the tab names "Checklist" and "Attachments", the
header in row 4, and the two hidden columns G and H. They are how a tick finds
its step.

## Set it up once

1. Apply the migration, after a clear yes from the maintainer. Never `db push`.
2. Deploy the function with the JWT check off. It checks Google's signed token
   itself:
   `supabase functions deploy grants-sync --no-verify-jwt`
3. In the shared Google account, create an Apps Script project named "LSP Grant
   Folders". Paste in `Code.gs` and `appsscript.json`.
4. Run `grantFoldersSetup`. Google asks for permission the first time. It finds
   or makes the main folder, Templates and the calendar, and prints a script id.
5. In `app_private.settings`, set `grants_sync_email` to the shared account's
   address and `grants_sync_audience` to that script id. Neither is a secret.
   Without both, the function refuses every call.
6. Run `grantFoldersSaveLinks`, so the dashboard can link to the folder and
   calendar.
7. Run `grantFoldersPreview` and read the log. It changes nothing.
8. Run `grantFoldersTurnOn`.

Grants that were already Viable get no folder on their own. Open each one and
press "Make the folder".

## Share it

Nothing is shared until you say so. In Project Settings, Script Properties, add
the email addresses, separated by commas:

- `gf|editors`: can edit the folders and the calendar
- `gf|viewers`: can see the calendar only

Then run `grantFoldersShare`. Google emails each new person. To take someone
off, remove them in Drive and in Calendar, and delete them from the property.

## Turn it off

Run `grantFoldersTurnOff`. Folders and events stay as they are. To shut the
website side as well, empty `grants_sync_audience`.

## When something looks wrong

| You see | What to do |
| --- | --- |
| "On its way" for more than 20 minutes | Open the project, Executions, and read the last error. Check that it is turned on |
| "The folder was not made" in the dashboard | Read the reason there and press "Try again". It tries five times on its own |
| "The Templates folder is empty or missing" | Put it back: the folder must be named "Templates", inside the main folder |
| `The website said no ... not_paired` or `wrong_script` | The script id is missing or changed, for example after the project was copied. Run `grantFoldersPair` and update `grants_sync_audience` |
| `The website said no ... wrong_account` | The script is running in another Google account. It must run in the one named in `grants_sync_email` |
| A calendar event keeps changing back | It comes from the dashboard. Change the date there |
| A tick does not reach the dashboard | Wait 10 minutes. If the step was renamed in the dashboard, tick the new row |

## Rules it keeps

- It never deletes a folder, and never edits a file after it is filled in,
  except the Checklist tab.
- It never touches calendar events that people add by hand.
- It holds no password or key.
- Rows people add to the checklist stay in the sheet and do not go to the
  dashboard.

Tests: `src/lib/dashboard/test/grantFolders.test.mjs` runs `Code.gs` with
stand-ins for Google, and `supabase/functions/grants-sync/logic_test.ts` covers
the website side.
