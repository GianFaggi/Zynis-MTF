# Spec Delta

## Purpose

Tells the user what a new version of MTF brought, in one short notice in plain words, once per device, and keeps the last messages in Settings. It never blocks the Desk and needs no connection.

## ADDED Requirements

### Requirement: Notice after an update
When MTF starts on a device that has not yet seen some of the News this version carries, it SHALL show a notice titled "Lo nuevo en MTF" / "What's new in MTF" with that News. When there is no unseen News for that device, it SHALL show nothing. The notice SHALL be decided at launch: nothing SHALL make it appear later in the same session.

#### Scenario: A version with something to tell
- **WHEN** a device in use starts, for the first time, a version that brings one piece of News
- **THEN** the notice appears with that News and an "Entendido" button

#### Scenario: A version with nothing to tell
- **WHEN** a device that has seen all the News starts a version that adds none
- **THEN** no notice appears

#### Scenario: Signing in does not bring it up
- **WHEN** no notice appeared at launch and the user signs in to an Account
- **THEN** no notice appears in that session

### Requirement: Plain and short
Each piece of News SHALL be one or two sentences, at most 160 characters in each language, in words that need no technical knowledge and with no version number. It SHALL be shown in the current UI language, in Spanish or English, and SHALL follow a change of language.

#### Scenario: In English
- **WHEN** the UI is in English and the notice appears
- **THEN** its title, its News and its "Got it" button are in English

#### Scenario: Language switched while it shows
- **WHEN** the notice is showing in Spanish and the user switches MTF to English
- **THEN** the notice is in English

### Requirement: Skipped versions together
When a device skipped several versions, all the News it has not seen SHALL appear in one notice, newest first. When it is taller than the space it has, the News SHALL scroll inside the notice and its button SHALL stay visible.

#### Scenario: Two versions skipped
- **WHEN** a device starts a version after skipping two that each brought News
- **THEN** one notice shows both, the newest first, and one "Entendido" closes it

#### Scenario: Low screen
- **WHEN** the notice holds more News than fits on a phone held sideways
- **THEN** the News scrolls inside the notice and "Entendido" is visible without scrolling

### Requirement: Closed once per device
Activating "Entendido" SHALL close the notice and mark all the News of this version as seen on that device, so it does not appear again there. A notice the user did not close SHALL appear again on the next launch. Nothing else SHALL close it for good.

#### Scenario: Entendido
- **WHEN** the user activates "Entendido" and reloads MTF
- **THEN** the notice does not appear

#### Scenario: Left open
- **WHEN** the notice is showing and the user reloads MTF without activating "Entendido"
- **THEN** the notice appears again with the same News

#### Scenario: Back to an earlier version
- **WHEN** a device that has seen this version's News starts an earlier version and then this one again
- **THEN** no notice appears in either

### Requirement: Not on a new device
On a device's first launch MTF SHALL show no notice and SHALL take all the News of that version as seen: that device gets the Welcome Card. A device that already had its Welcome Card before News existed SHALL see the first notice.

#### Scenario: First launch
- **WHEN** MTF opens for the first time on a device
- **THEN** the Welcome Card is on the Desk and no notice appears, on that launch or after a reload

#### Scenario: Next version on that device
- **WHEN** that device later starts a version that brings one new piece of News
- **THEN** the notice shows only that one

#### Scenario: Device already in use
- **WHEN** a device that used MTF before this feature starts the first version that has it
- **THEN** the notice appears

### Requirement: News that needs an Account
News that only makes sense with an Account SHALL be shown only where there is a session, in the notice and in Settings. When all the unseen News needs an Account and there is no session at launch, MTF SHALL show no notice and SHALL take it as seen.

#### Scenario: Signed in
- **WHEN** a signed-in device in use starts the first version with this feature
- **THEN** the notice shows joining notes and coming back to another device

#### Scenario: No Account
- **WHEN** a device in use with no session starts that version
- **THEN** the notice shows joining notes and nothing about other devices

#### Scenario: Only Account News left
- **WHEN** the only unseen News needs an Account and the device has no session
- **THEN** no notice appears, and none appears for that News on a later launch after signing in

### Requirement: The Desk stays usable
The notice SHALL NOT be modal: with it showing, the user SHALL be able to pan, zoom, write, drag and use every control on the screen, with touch, mouse and keyboard. It SHALL NOT take the focus when it appears, SHALL NOT overlap the floating controls, and SHALL NOT use the accent color.

#### Scenario: Working with the notice showing
- **WHEN** the notice is showing and the user pans the Desk, writes a new Card and drags it
- **THEN** everything works as usual and the notice is still there

#### Scenario: Narrow phone
- **WHEN** the notice is showing on a 320 px wide screen
- **THEN** it fits the width and overlaps neither the wordmark, the tools, the Dock, the `+` button nor a toast

#### Scenario: Search
- **WHEN** the notice is showing and the user opens search
- **THEN** the notice steps aside while search is open and comes back when it closes

### Requirement: One notice at a time
While the notice is showing, the install nudge SHALL wait, and SHALL appear once the notice is closed if it was due. An open sheet or dialog SHALL stay in front of the notice.

#### Scenario: Install nudge due
- **WHEN** the notice is showing on an iPhone with MTF not installed and the user keeps a new Card
- **THEN** the install nudge does not appear until the user activates "Entendido"

#### Scenario: First sign-in dialog
- **WHEN** the notice is showing and the dialog that asks which Desk to keep opens
- **THEN** the dialog is in front and the notice cannot be used until it closes

### Requirement: Read it again in Settings
Settings SHALL show a "Lo nuevo en MTF" / "What's new in MTF" section with the last three pieces of News for that device, newest first, seen or not. Opening Settings SHALL NOT mark anything as seen.

#### Scenario: After closing the notice
- **WHEN** the user activated "Entendido" and later opens Settings
- **THEN** the section shows the same News

#### Scenario: More than three
- **WHEN** the version carries five pieces of News for that device
- **THEN** the section shows the three newest

#### Scenario: On a new device
- **WHEN** a user on their first launch opens Settings
- **THEN** the section shows the last News, though no notice appeared

### Requirement: No connection needed
News SHALL be part of the app itself: showing it, closing it and reading it again SHALL work with no connection and no Account, and SHALL make no network request.

#### Scenario: Offline
- **WHEN** a device in use starts the new version with no connection
- **THEN** the notice appears, "Entendido" closes it, and no request is made

### Requirement: What was seen stays on the device
What a device has seen SHALL be a device setting, like the theme: not in the data document, the Backup or sync. An Import, signing in and signing out SHALL leave it as it was. If the browser refuses to read storage, MTF SHALL keep working and SHALL show no notice.

#### Scenario: Two devices
- **WHEN** the user activates "Entendido" on the phone and then opens the same version on the PC with the same Account
- **THEN** the PC shows its own notice

#### Scenario: Import
- **WHEN** the user closed the notice, imports a Backup and reloads
- **THEN** the notice does not appear

#### Scenario: Storage refused
- **WHEN** the browser refuses to read storage
- **THEN** MTF opens as usual, with no notice
