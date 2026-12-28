# joined-cards Specification

## Purpose
Lets the user join Cards that serve the same purpose, whatever Area they sit in, so that seeing one reminds them of the others. It covers choosing and joining Cards, the clip and the group highlight, leaving a group, and how joins are kept.

## Requirements
### Requirement: Joining mode
The Dock SHALL start with one clip button, "Unir notas" (EN "Join notes"), that turns joining mode on. While it is on, MTF SHALL show a bar with how many Cards are chosen, or "Tocá las notas" (EN "Tap the notes") while none is, with "Cancelar" and "Unir", and the button SHALL show as pressed. Search, pan, zoom and the Dock buttons that move the view SHALL keep working; Tidy up SHALL NOT be offered. None of it SHALL use the accent color.

#### Scenario: Turn it on
- **WHEN** the user activates the clip button
- **THEN** a bar reads "Tocá las notas", with "Cancelar" and "Unir"

#### Scenario: A narrow phone
- **WHEN** MTF is open on a 320 px or 360 px wide screen, also while the sync sign shows
- **THEN** the clip button is reachable and no floating control overlaps another

#### Scenario: Fly to another Area while joining
- **WHEN** joining mode is on with 1 Card chosen and the user activates "Vida" in the Dock
- **THEN** the view moves to Vida and the Card is still chosen

### Requirement: Choosing Cards
In joining mode, tapping or clicking a Card anywhere, its Items' boxes and its clip included, SHALL choose it, and tapping it again SHALL leave it out. It SHALL NOT open the editor, check an Item or highlight a group. A chosen Card SHALL be clearly marked, also in the far look and while search dims it.

#### Scenario: Choose and leave out
- **WHEN** the user taps the Cards Pasajes and Valija, then Pasajes again
- **THEN** only Valija is chosen and the bar shows 1

#### Scenario: Tap an Item's box
- **WHEN** joining mode is on and the user taps the box of an unchecked Item
- **THEN** the Card is chosen, the Item stays unchecked and no Win is counted

#### Scenario: Chosen when zoomed out
- **WHEN** the user chooses a Card and zooms out to the far look
- **THEN** the Card still shows as chosen

### Requirement: The Desk stays put while joining
In joining mode, dragging with one finger or the mouse SHALL pan the Desk wherever the press started, Cards and Area labels included. No Card SHALL be moved or created, and no Area moved or resized. A second finger SHALL zoom as always.

#### Scenario: Drag starting on a Card
- **WHEN** joining mode is on and the user drags with the mouse starting on a Card
- **THEN** the Desk pans, the Card keeps its position and it is not chosen

#### Scenario: Press and hold on a phone
- **WHEN** joining mode is on and the user holds a finger on a Card and then drags
- **THEN** the Card is not lifted and the Desk pans

#### Scenario: Zoom while joining
- **WHEN** the user has 2 Cards chosen and pinches to zoom out
- **THEN** the Desk zooms and both Cards are still chosen

### Requirement: Leaving joining mode
"Cancelar", the clip button or `Esc` SHALL leave joining mode with nothing chosen and nothing written. With search open, `Esc` SHALL close search first. A reload or an Import SHALL also leave it.

#### Scenario: Cancel
- **WHEN** the user has chosen 3 Cards and activates "Cancelar"
- **THEN** joining mode ends, no Card is marked, and every Card is as it was

#### Scenario: Esc with search open
- **WHEN** joining mode is on with 2 Cards chosen, search is open, and the user presses `Esc`
- **THEN** search closes and the 2 Cards are still chosen

### Requirement: Unir needs two Cards
"Unir" SHALL be available only with at least two Cards chosen. A chosen Card that leaves the Desk meanwhile, for example because a sync removed it, SHALL no longer count.

#### Scenario: One Card
- **WHEN** only one Card is chosen
- **THEN** "Unir" is not available

#### Scenario: A chosen Card is gone
- **WHEN** 2 Cards are chosen and a sync brings the deletion of one of them
- **THEN** the bar shows 1 and "Unir" is not available

### Requirement: Naming a new Purpose
When no chosen Card is a Purpose or joined to one on the Desk, "Unir" SHALL ask what they go together for. The user SHALL be able to type a name, and MTF then writes a Card with that title in the middle of the view, or to pick one of the chosen Cards as the Purpose. With neither, it SHALL NOT join. Closing the question SHALL go back to joining mode with the same Cards chosen.

#### Scenario: Type a name
- **WHEN** the user chooses Pasajes, Valija and Hotel, activates "Unir", types "Viaje a Chile" and confirms
- **THEN** a Card titled "Viaje a Chile" is on the Desk, in the Area at the middle of the view, and the three Cards are joined to it

#### Scenario: Pick one of the Cards
- **WHEN** the user chooses "Viaje a Chile", Pasajes and Valija, and picks "Viaje a Chile" as the Purpose
- **THEN** Pasajes and Valija are joined to it and no Card is created

#### Scenario: Blank name
- **WHEN** the name is empty or only spaces and no Card is picked
- **THEN** the question cannot be confirmed

#### Scenario: Close the question
- **WHEN** the user closes the question without confirming
- **THEN** nothing is written and the same Cards are still chosen

### Requirement: Joining to an existing Purpose
When the chosen Cards involve exactly one Purpose on the Desk, because one of them is it or is joined to it, "Unir" SHALL join the others to that Purpose without asking. A Card whose Purpose is in the Jar SHALL count as having none, and joining it SHALL replace its join.

#### Scenario: Add a Card to a group
- **WHEN** the user chooses Pasajes, joined to "Viaje a Chile", and the loose Card Seguro, and activates "Unir"
- **THEN** Seguro is joined to "Viaje a Chile" and nothing is asked

#### Scenario: Already together
- **WHEN** every chosen Card already belongs to the same group
- **THEN** nothing is written and MTF says they already go together

### Requirement: Choosing between Purposes
When the chosen Cards involve more than one Purpose on the Desk, "Unir" SHALL ask which one to keep. Every chosen Card SHALL join the one the user picks. A chosen Purpose that is not kept SHALL join it as an ordinary joined Card, with every Card that was joined to it, in the Jar included. Cards that were not chosen SHALL otherwise keep their Purpose.

#### Scenario: Two joined Cards
- **WHEN** the user chooses Pasajes (joined to "Viaje a Chile") and Regalos (joined to "Navidad"), and picks "Viaje a Chile"
- **THEN** both are joined to "Viaje a Chile", and the other Cards of "Navidad" stay joined to "Navidad"

#### Scenario: Two Purposes
- **WHEN** the user chooses the Cards "Viaje a Chile" and "Navidad", each with Cards joined to it, and picks "Viaje a Chile"
- **THEN** "Navidad" and all of its Cards are joined to "Viaje a Chile", and "Navidad" is no longer a Purpose

### Requirement: One Purpose per Card
A Card SHALL be joined to at most one Purpose, and a Purpose SHALL never be joined to another. A Purpose is a Card that at least one other Card is joined to; it SHALL otherwise behave as any Card.

#### Scenario: The last Card leaves
- **WHEN** the only Card joined to "Viaje a Chile" is removed from it
- **THEN** "Viaje a Chile" is an ordinary Card with no clip

### Requirement: After joining
After joining, MTF SHALL leave joining mode, highlight the group and show a toast naming the Purpose.

#### Scenario: The group shows
- **WHEN** the user joins three Cards to "Viaje a Chile"
- **THEN** those Cards and "Viaje a Chile" are highlighted, and a toast names "Viaje a Chile"

### Requirement: The clip on a Card
A joined Card on the Desk SHALL show a clip with its Purpose's name, and a Purpose SHALL show a clip with the number of Cards joined to it, those in the Jar included. The name SHALL follow the Purpose's title, and read as elsewhere when the title is empty. In the far look the clip SHALL still show. It SHALL NOT use the accent color.

#### Scenario: A joined Card and its Purpose
- **WHEN** Pasajes, Valija and Hotel are joined to "Viaje a Chile"
- **THEN** each of them shows a clip with "Viaje a Chile", and "Viaje a Chile" shows a clip with "3 notas"

#### Scenario: Rename the Purpose
- **WHEN** the user changes the title "Viaje a Chile" to "Chile 2027"
- **THEN** every Card joined to it shows "Chile 2027"

#### Scenario: Zoomed out
- **WHEN** the user zooms out to the far look
- **THEN** joined Cards and their Purpose still show a clip next to their titles

### Requirement: A clip color per group
The clip of a group SHALL have one color, the same on its Purpose, on every Card joined to it and in the group bar, in the far look too. A new group SHALL get a color no other group on the Desk has while one is free, preferring one no Area has. The color SHALL stay while the group exists and be the same on every device once synced. Only the clip and the outline of the Purpose SHALL show it: a Card keeps its Area's color.

#### Scenario: Two groups
- **WHEN** the Desk has the groups "Viaje a Chile" and "Navidad", with Cards in the same Areas
- **THEN** the clips of each group share one color, and the two colors are different, also when zoomed out

#### Scenario: Another group goes away
- **WHEN** the user deletes the Purpose "Viaje a Chile"
- **THEN** the clips of "Navidad" keep their color

#### Scenario: Two groups become one
- **WHEN** the user joins the Purpose "Navidad" to "Viaje a Chile"
- **THEN** every Card of "Navidad" shows the clip color of "Viaje a Chile"

#### Scenario: More groups than colors
- **WHEN** every color is already used by a group on the Desk and the user makes one more group
- **THEN** the new group shares a color with another one, and its name still tells them apart

### Requirement: A Purpose stands apart from its Cards
A Purpose on the Desk SHALL have an outline in its group's clip color and look like a small stack of sheets, in the far look too and also when it is a finished Card, while at least one Card is joined to it.

#### Scenario: A Purpose and a joined Card
- **WHEN** Pasajes is joined to "Viaje a Chile"
- **THEN** "Viaje a Chile" looks like a stack of sheets outlined in the color of its clip, and Pasajes has the outline of any Card

### Requirement: Highlighting a group
Activating the clip on a Card SHALL outline the Purpose and every Card on the Desk joined to it, and dim the rest, without opening the editor or changing anything. MTF SHALL also show a small bar with the names of the Purpose and of those Cards. Activating a name SHALL fly to that Card.

#### Scenario: Tap the clip
- **WHEN** the user taps the clip on Valija
- **THEN** "Viaje a Chile", Pasajes, Valija and Hotel are outlined, the other Cards are dimmed, and the editor does not open

#### Scenario: A Card in another Area
- **WHEN** the group is highlighted on a phone showing Trabajo and the user taps "Hotel", which is in Vida, in the bar
- **THEN** the view moves to Hotel and the group stays highlighted

### Requirement: Ending the highlight
The highlight SHALL end, and every Card look normal again, with the bar's close button, `Esc`, or the clip of a highlighted Card. Opening search or turning joining mode on SHALL also end it, and highlighting a group SHALL close search. With a sheet open, `Esc` SHALL close only the sheet.

#### Scenario: Tap the clip again
- **WHEN** a group is highlighted and the user taps the clip of one of its Cards
- **THEN** no Card is outlined or dimmed and the bar is gone

#### Scenario: Open search
- **WHEN** a group is highlighted and the user opens search
- **THEN** the highlight ends and search works as always

### Requirement: Removing a Card from its Purpose
The editor of a joined Card SHALL show its Purpose's name with a "Quitar" (EN "Remove") button that ends the join, leaving both Cards where they are with their content. The editor of a Purpose SHALL show how many Cards are joined to it.

#### Scenario: Remove
- **WHEN** the user opens Hotel and activates "Quitar" next to "Viaje a Chile"
- **THEN** Hotel has no clip, stays in its place, and "Viaje a Chile" shows one Card fewer

### Requirement: Deleting a Purpose
Deleting a Purpose, or closing its editor with nothing left in it, SHALL NOT delete or move the Cards joined to it: they SHALL be loose, with no clip.

#### Scenario: Delete the Purpose
- **WHEN** the user deletes "Viaje a Chile"
- **THEN** Pasajes, Valija and Hotel stay where they are, with their content and Wins, and show no clip

### Requirement: Joins do not move Cards
Joining SHALL NOT change any chosen Card's Area, position, content or Wins. Moving a Card, by dragging, with Place or with Tidy up, SHALL move only what it moves today, and SHALL keep every join.

#### Scenario: Join across Areas
- **WHEN** the user joins Pasajes in Trabajo and Hotel in Vida
- **THEN** each stays in its Area and position, with its Area's color

#### Scenario: Drag a joined Card
- **WHEN** the user drags Hotel to Recordar
- **THEN** only Hotel moves, and it is still joined to its Purpose

### Requirement: Joins are kept
Every join SHALL be saved as soon as it is made or ended and restored after a reload. Data saved before joins existed SHALL open unchanged, with no Card joined.

#### Scenario: Reload
- **WHEN** the user joins three Cards and reloads MTF
- **THEN** they are still joined to the same Purpose

#### Scenario: Data from before
- **WHEN** MTF opens a Desk saved by a version without joins
- **THEN** every Card is as it was and none shows a clip

### Requirement: Joins agree after a sync
Joins changed on two devices SHALL read the same on every device once both have synced, and SHALL never leave a Purpose inside another. A Card whose Purpose no longer exists SHALL be loose. When Purposes were joined to each other on different devices, all their Cards SHALL end up in one group.

#### Scenario: The Purpose deleted on the other device
- **WHEN** the phone deletes "Viaje a Chile" while the PC, offline, joins Seguro to it, and both sync
- **THEN** on both devices "Viaje a Chile" is gone and Seguro is on the Desk with no clip

#### Scenario: A Purpose joined elsewhere
- **WHEN** the phone joins Seguro to "Navidad" while the PC, offline, joins the Purpose "Navidad" to "Viaje a Chile", and both sync
- **THEN** on both devices Seguro and "Navidad" are joined to "Viaje a Chile"

#### Scenario: Each into the other
- **WHEN** the phone joins the Purpose A to B while the PC, offline, joins B to A, and both sync
- **THEN** both devices show the same one of them as the Purpose, with every Card of both groups joined to it

### Requirement: Joining with the keyboard
Everything in joining SHALL work with the keyboard. In joining mode, `Enter` or `Space` on a focused Card SHALL choose it or leave it out, and assistive technology SHALL be told whether it is chosen. The clip on a Card SHALL be focusable, with a name that says what it does.

#### Scenario: Choose with Enter
- **WHEN** joining mode is on, a Card has keyboard focus and the user presses `Enter`
- **THEN** the Card is chosen, it is announced as chosen, and the editor does not open

#### Scenario: Highlight with the keyboard
- **WHEN** the clip of a joined Card has keyboard focus and the user presses `Enter`
- **THEN** its group is highlighted

### Requirement: Joining works offline
Joining, highlighting and removing SHALL work with no connection and no account, and SHALL make no request.

#### Scenario: Offline
- **WHEN** the device is offline with no account and the user joins two Cards
- **THEN** they are joined, and no request is made

### Requirement: Joining in both languages
Every text of joining SHALL be in Spanish and English, following the app's language. Names the user wrote SHALL stay as written.

#### Scenario: English
- **WHEN** the language is English and the user turns joining mode on
- **THEN** the bar reads "Cancel" and "Join", and a Purpose with three Cards shows "3 notes"
