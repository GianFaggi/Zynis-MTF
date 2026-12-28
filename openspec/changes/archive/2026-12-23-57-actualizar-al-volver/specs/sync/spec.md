# Spec Delta

## ADDED Requirements

### Requirement: Fetching on arrival is a choice
Settings → Cuenta SHALL offer "Traer lo nuevo al entrar" / "Get what's new on opening" with Sí / No while signed in, on by default. It SHALL be remembered on the device across reloads, like the theme. It is a device setting: it SHALL NOT be part of the data document, a Backup or sync, and an Import SHALL leave it as it was. While it is off, a line under it SHALL say, in calm words, that other devices' changes arrive with Sincronizar ahora and that this device's still go up.

#### Scenario: On by default
- **WHEN** a signed-in user who never touched the option opens Settings
- **THEN** "Traer lo nuevo al entrar" is set to Sí

#### Scenario: No session
- **WHEN** a user with no session opens Settings
- **THEN** the option is not shown

#### Scenario: Kept across reloads
- **WHEN** the user sets the option to No and reloads MTF
- **THEN** it is still No, and that launch fetches nothing

#### Scenario: Changing it makes no request
- **WHEN** the user switches the option on or off
- **THEN** no request is made, and the next arrival follows the new choice

#### Scenario: Import leaves it
- **WHEN** the option is off and the user imports a Backup
- **THEN** the option is still off

### Requirement: With the option off, arriving only sends
While "Traer lo nuevo al entrar" is off, an arrival SHALL NOT fetch and SHALL send what is pending on this device. Until the device has completed its first sync with the Account, or while an Import or a recovery waits to become the Account's Desk, an arrival SHALL run in full, as with the option on.

#### Scenario: Nothing arrives by itself
- **WHEN** the option is off, another device changed a Card, and the user opens MTF, returns to it or comes back after idling
- **THEN** nothing is fetched and the Desk stays as it was

#### Scenario: Earlier pending changes go up
- **WHEN** the option is off and changes made with no connection are still pending at launch
- **THEN** they are sent, and nothing is fetched

#### Scenario: Signing in with the option off
- **WHEN** the option is off and the user signs in, for the first time on this device, to an Account that has notes, on a device with its own notes
- **THEN** MTF fetches and shows the first sign-in dialog

#### Scenario: Dialog closed without choosing
- **WHEN** the option is off and the user closed the first sign-in dialog of a new Account without choosing
- **THEN** the dialog comes back on the next arrival

#### Scenario: Away for too long
- **WHEN** the option has been off for longer than the server keeps deletions and the user activates Sincronizar ahora
- **THEN** MTF applies the first sign-in rule, and if the user closes its dialog without choosing, it comes back on the next Sincronizar ahora

## MODIFIED Requirements

### Requirement: What travels
Sync SHALL carry every Area, every Card (on the Desk and in the Jar, with its Items and its handwriting, each stroke with its color and width) and every Win of the signed-in Account. It SHALL NOT carry device settings: the language, the theme, Mi disposición, Frasco por área, Escritura a mano, the pens, Traer lo nuevo al entrar, the Welcome Card flag, the install nudge and the session stay on each device.

#### Scenario: A Card reaches the other device
- **WHEN** the user writes a Card on the phone, leaves MTF, and then opens MTF on the PC with the same Account
- **THEN** the Card is on the PC's Desk, in the same Area and position, with its Items

#### Scenario: Handwriting reaches the other device
- **WHEN** the user writes by hand in a Card on the iPad, leaves MTF, and then opens MTF on the PC with the same Account
- **THEN** the Card on the PC shows the same handwriting

#### Scenario: Colored handwriting reaches the other device
- **WHEN** the user writes in a Card with a red pen and a thick Tinta on the iPad, leaves MTF, and then opens MTF on the PC
- **THEN** the Card on the PC shows the same strokes in the same color and width

#### Scenario: Wins reach the other device
- **WHEN** the user checks an Item on the phone and later opens MTF on the PC
- **THEN** Mis logros on the PC counts that Win on the day it happened

#### Scenario: Settings stay on each device
- **WHEN** the user switches the PC to the dark theme and English and then opens MTF on the phone
- **THEN** the phone keeps its own theme and language

#### Scenario: The handwriting setting stays on each device
- **WHEN** the user turns "Escritura a mano" on on the iPad and then opens MTF on the phone
- **THEN** the phone keeps "Escritura a mano" as it was

#### Scenario: The pens stay on each device
- **WHEN** the user changes Lápiz 2 to green on the iPad and then opens MTF on the phone
- **THEN** the phone's Lápiz 2 is as it was

#### Scenario: Fetching on arrival stays on each device
- **WHEN** the user sets "Traer lo nuevo al entrar" to No on the PC and then opens MTF on the phone
- **THEN** the phone keeps the option as it was

### Requirement: Arriving fetches the Desk
A signed-in device arrives when MTF launches, becomes visible again, or receives input after counting as gone for being idle. While "Traer lo nuevo al entrar" is on, MTF SHALL then fetch what changed in the Account since its last sync, merge it, and then send what is pending on this device.

#### Scenario: Launch
- **WHEN** a signed-in user launches MTF with a connection
- **THEN** MTF fetches the Account's changes, merges them and sends its own pending changes

#### Scenario: Back to the app
- **WHEN** the user switches back to MTF from another app or tab
- **THEN** MTF fetches and merges the Account's changes made meanwhile on another device

### Requirement: Idle counts as leaving
When MTF stays visible for 2.5 minutes with no input, it SHALL count as leaving, whether or not something is pending, and SHALL send what is pending. The next input SHALL count as arriving. Input is a tap or click, a key, the wheel, the pointer moving over MTF, or MTF's window getting the focus back. A pointer event that reports no movement SHALL NOT count.

#### Scenario: PC left open
- **WHEN** the user edits a Card on the PC and walks away with MTF still open
- **THEN** after 2.5 minutes with no input the change is sent

#### Scenario: Coming back to the PC
- **WHEN** the user returns to that PC and moves the mouse
- **THEN** MTF fetches the changes made meanwhile on the phone

#### Scenario: Coming back with nothing pending
- **WHEN** MTF stayed visible on the PC for more than 2.5 minutes with no input and nothing pending, the user wrote a Card on the phone meanwhile, and then uses the PC again
- **THEN** the Card appears on the PC with no reload, no tab switch and no Sincronizar ahora

#### Scenario: Second monitor
- **WHEN** MTF stays visible on one monitor while the user works in another window for more than 2.5 minutes, and then the user switches to MTF with the keyboard
- **THEN** MTF fetches the changes made meanwhile

#### Scenario: A short pause
- **WHEN** the user pauses for less than 2.5 minutes and goes on using MTF
- **THEN** nothing is fetched or sent because of the pause

### Requirement: Sync now
Settings → Cuenta SHALL offer "Sincronizar ahora" / "Sync now" while signed in. It SHALL fetch and send at once, whether "Traer lo nuevo al entrar" is on or off.

#### Scenario: Sync now
- **WHEN** the user activates Sincronizar ahora
- **THEN** MTF fetches the Account's changes, merges them and sends its pending changes

#### Scenario: Sync now with the option off
- **WHEN** "Traer lo nuevo al entrar" is off and the user activates Sincronizar ahora
- **THEN** MTF fetches, merges and sends all the same

### Requirement: No polling
MTF SHALL NOT fetch from the server on a timer. The only request MTF repeats on its own while the user works SHALL be a wake-up of the server, at most once every 10 minutes, and only while there are pending changes, MTF is visible and the user is not idle; it SHALL NOT read or write any data.

#### Scenario: Reading only
- **WHEN** a signed-in user keeps using MTF for an hour, never pausing for 2.5 minutes, and changes nothing
- **THEN** no request is made after the arrival's sync

#### Scenario: Nobody there
- **WHEN** MTF stays open and visible for an hour with nothing pending and nobody uses it
- **THEN** no request is made during that hour

#### Scenario: Nobody there and the send failed
- **WHEN** the idle send failed and its retries ended, and nobody uses MTF
- **THEN** no further request is made, wake-ups included, until the user or the connection comes back

#### Scenario: Writing for a long time
- **WHEN** a signed-in user keeps editing for 40 minutes without leaving
- **THEN** MTF wakes the server at most once every 10 minutes, so the leaving send finds it awake

### Requirement: Sync in both languages
Every sync text (the dialog, the toast, the status, the option to fetch on arrival and its line, the recovery, the indicator's name) SHALL exist in Spanish and English and follow the current language.

#### Scenario: English
- **WHEN** the language is English and a sync brings changes
- **THEN** the toast reads "Your desk is up to date"

#### Scenario: The option in English
- **WHEN** the language is English and a signed-in user opens Settings
- **THEN** the option reads "Get what's new on opening"
