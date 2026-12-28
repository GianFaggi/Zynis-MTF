# backup Specification

## Purpose
Defines the Backup: the file that carries all of the user's Areas, Cards and Wins between devices until V2 sync exists. It covers what Export puts in the file and how the file leaves the device, how Import checks a file before anything changes, the confirmation before replacing the data, and what the Desk shows after an Import.

## Requirements

### Requirement: Backup section in Settings
The Settings sheet SHALL show a "Copia de seguridad" / "Backup" section with a short note that the notes are saved in this browser and that a Backup moves them to another device, an Export button and an Import button. These controls SHALL NOT use the accent color.

#### Scenario: Open the Backup section
- **WHEN** the user opens Settings
- **THEN** the Backup section shows its note, an Export button and an Import button

### Requirement: Export makes a Backup file
Export SHALL produce one JSON file named `mtf-backup-YYYY-MM-DD.json`, with the local date of the export, that holds the user's whole data document: every Area, every Card (on the Desk and in the Jar) with its Items, and every win event, at the current schema version, plus a marker that identifies it as an MTF Backup and the moment it was exported. Device settings (language, theme, dismissed hints) SHALL NOT be part of the file.

#### Scenario: File name
- **WHEN** the user exports on October 11, 2026 (local time)
- **THEN** the file is named `mtf-backup-2026-10-11.json`

#### Scenario: Everything is in the file
- **WHEN** the user has Cards on the Desk, Cards in the Jar and Wins, and exports
- **THEN** the file contains all of those Areas, Cards, Items and win events

#### Scenario: Language is not exported
- **WHEN** the user exports with the language set to English
- **THEN** the file has no language setting

#### Scenario: Theme is not exported
- **WHEN** the user exports with the theme set to Dark
- **THEN** the file has no theme setting

### Requirement: Export shares on phones and downloads elsewhere
On a touch device whose browser can share files, Export SHALL open the system share sheet with the Backup file. Everywhere else, and when sharing fails for any reason other than the user cancelling, Export SHALL download the file. Cancelling the share sheet SHALL do nothing else. After the file was handed to the share sheet or downloaded, MTF SHALL show a toast naming the file.

#### Scenario: PC
- **WHEN** the user exports on a desktop browser
- **THEN** the file `mtf-backup-YYYY-MM-DD.json` is downloaded
- **AND** a toast confirms it

#### Scenario: Phone that can share files
- **WHEN** the user exports on a phone whose browser can share files
- **THEN** the system share sheet opens with the Backup file

#### Scenario: Share cancelled
- **WHEN** the share sheet opens and the user closes it without choosing a target
- **THEN** nothing is downloaded and no error is shown

#### Scenario: Share fails
- **WHEN** the share sheet cannot open the file
- **THEN** the file is downloaded instead

### Requirement: What a valid Backup is
Import SHALL accept a file only when it is an MTF Backup whose schema version MTF understands and whose Areas, Cards, Items and win events all have a valid shape: unique ids, the expected fields with the expected types, Area colors from the known set, every Card in an Area of the file, well-formed handwriting (stroke styles included) on every Card that has one, and at least one Area. A Card without handwriting SHALL be valid. An older version SHALL be migrated to the current one.

#### Scenario: Valid Backup accepted
- **WHEN** the user picks a Backup exported by this version of MTF
- **THEN** MTF offers to import it

#### Scenario: Backup with handwriting
- **WHEN** the user exports a Desk with a handwritten Card and imports the file on another device
- **THEN** the Card arrives with its handwriting exactly as written

#### Scenario: Backup with colored handwriting
- **WHEN** the user exports a Desk with a Card written with several pens and imports the file on another device
- **THEN** every stroke arrives with the color and width it was drawn with

#### Scenario: Backup from before handwriting
- **WHEN** the user picks a Backup exported by a version of MTF without handwriting
- **THEN** MTF offers to import it, and its Cards arrive without handwriting

#### Scenario: Backup from before pens
- **WHEN** the user picks a Backup with handwriting exported by a version of MTF without pens
- **THEN** MTF offers to import it, and its handwriting looks as it did, in Tinta

#### Scenario: Damaged handwriting
- **WHEN** a Card in the file has handwriting with a missing or wrongly typed part, or a stroke style whose color or width is not valid
- **THEN** MTF refuses the file as damaged and the current data stays exactly as it was

### Requirement: Joined Cards in a Backup
A Backup SHALL carry which Card each Card is joined to and each group's clip color, from the known set. When the Card one is joined to is not in the file, the Backup SHALL still be valid and that Card SHALL be loose.

#### Scenario: Backup with joined Cards
- **WHEN** the user exports a Desk with Cards joined to a Purpose and imports the file on another device
- **THEN** the same Cards are joined to the same Purpose, on the Desk and in the Jar, with the same clip color

#### Scenario: Backup from before joins
- **WHEN** the user picks a Backup exported by a version of MTF without joins
- **THEN** MTF offers to import it, and its Cards arrive with none joined

#### Scenario: The Purpose is not in the file
- **WHEN** a Card in the file is joined to a Card that was deleted before the export
- **THEN** MTF offers to import it, and that Card arrives loose

#### Scenario: Damaged join
- **WHEN** a Card in the file has a join that is not a valid id, or a clip color outside the known set
- **THEN** MTF refuses the file as damaged and the current data stays exactly as it was

### Requirement: Import checks the file before anything changes
Import SHALL let the user pick a file and SHALL read it without changing any data. When the file is refused, MTF SHALL show a clear message for the reason, and the user's current data SHALL stay exactly as it was.

#### Scenario: Not an MTF Backup
- **WHEN** the user picks a file that is not JSON, or JSON that is not an MTF Backup
- **THEN** MTF says the file is not an MTF Backup
- **AND** the current Areas, Cards and Wins are unchanged

#### Scenario: Backup from a newer MTF
- **WHEN** the user picks a Backup whose schema version is higher than the one this MTF understands
- **THEN** MTF says the Backup was made by a newer version of MTF
- **AND** the current data is unchanged

#### Scenario: Damaged Backup
- **WHEN** the user picks an MTF Backup with a Card that has no id, or a Card whose Area does not exist in the file
- **THEN** MTF says the Backup is damaged and cannot be used
- **AND** the current data is unchanged

#### Scenario: Older Backup
- **WHEN** the user picks a valid Backup with an older schema version
- **THEN** MTF migrates it and offers to import it

### Requirement: Import asks before replacing
For an accepted file, MTF SHALL show what the Backup holds (export date, Cards on the Desk, Cards in the Jar, things done) and state that it replaces everything on this device, and SHALL replace the data only after the user explicitly confirms. Cancelling SHALL leave the data unchanged. Import SHALL always replace the whole data document; it SHALL NOT merge.

#### Scenario: Summary before confirming
- **WHEN** the user picks a valid Backup with 12 Cards on the Desk, 3 in the Jar and 40 things done
- **THEN** MTF shows those numbers and the export date
- **AND** asks for confirmation before replacing

#### Scenario: Cancel
- **WHEN** the confirmation is shown and the user cancels
- **THEN** the current data is unchanged

#### Scenario: Confirm
- **WHEN** the user confirms
- **THEN** the Areas, Cards and win events on this device are exactly those of the Backup
- **AND** Cards that existed only on this device are gone

### Requirement: The Desk after an Import
After a confirmed Import, MTF SHALL close Settings and any open editor, show the whole Desk with the imported Cards and the Jar with the imported Cards in it, show a toast confirming the Import, and keep the imported data after a reload. Mis logros and the wins counter SHALL count the imported win events. The language and other device settings SHALL stay as they were.

#### Scenario: Imported data is shown and kept
- **WHEN** the user confirms an Import and then reloads MTF
- **THEN** the Desk shows the imported Cards and the Jar holds the imported Cards in the Jar

#### Scenario: Language kept
- **WHEN** the user, with MTF in English, imports a Backup made on a device in Spanish
- **THEN** MTF stays in English

### Requirement: Round trip keeps the data exactly
Exporting a data document and importing the resulting file SHALL produce a document equal to the one exported, field by field.

#### Scenario: Export then import
- **WHEN** the user exports, changes some Cards, and imports the file they exported
- **THEN** the data is exactly what it was at the moment of the export

### Requirement: Backup works offline
Export and Import SHALL work with no connection and SHALL NOT make any request outside the MTF origin.

#### Scenario: Offline Backup
- **WHEN** the device is offline and the user exports and imports
- **THEN** both complete and no request leaves the MTF origin

### Requirement: An Import while signed in becomes the Account's Desk
When a device with a session imports a Backup, the imported Desk SHALL replace the Account's Desk on the next sync, as if the user had chosen Subir este: every imported Area, Card and Win wins over the Account's copy, and what is not in the file is deleted from the Account. The import confirmation SHALL say so.

#### Scenario: Import on a signed-in device
- **WHEN** a signed-in user imports a Backup and confirms
- **THEN** after the next sync, every device of the Account shows the imported Desk

#### Scenario: The confirmation says it
- **WHEN** a signed-in user picks a valid Backup to import
- **THEN** the confirmation says the Desk on the Account's other devices will be replaced too

#### Scenario: No session
- **WHEN** a user with no session imports a Backup
- **THEN** the Import behaves as before and nothing is sent
