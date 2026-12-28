# Spec Delta

## MODIFIED Requirements

### Requirement: Create a Card
The user SHALL be able to create a Card with the floating `+` button, which places it at the center of the view, and on PC by double-clicking empty paper, which places it there. A new Card SHALL open in the editor with the title field focused and SHALL belong to the Area it was placed in. While joining Cards, neither way SHALL create a Card.

#### Scenario: Create with the + button
- **WHEN** the user activates the `+` button while looking at the Area Vida
- **THEN** a new Card appears in the middle of the view, in Vida's color
- **AND** the editor opens with the title field focused

#### Scenario: Create by double-click
- **WHEN** the user double-clicks empty paper inside the Area Recordar
- **THEN** a new Card appears where they double-clicked and belongs to Recordar

#### Scenario: While joining
- **WHEN** joining mode is on and the user double-clicks empty paper
- **THEN** no Card is created, and the `+` button is not offered

### Requirement: Edit a Card
Tapping or clicking a Card, or pressing `Enter` on a focused Card, SHALL open it in the editor, except while joining Cards, when it chooses the Card instead. The editor SHALL edit the title, the free text and the checklist, show the Card's Area color, and save every change as it is made. It SHALL close with its close button, its "Guardar" (Save) button, `Esc` and by tapping outside it. The button is named Save, not Done, so it never reads as finishing the Card.

#### Scenario: Open and edit
- **WHEN** the user taps a Card, changes its title and closes the editor
- **THEN** the Card on the Desk shows the new title

#### Scenario: Keyboard
- **WHEN** a Card has keyboard focus and the user presses `Enter`
- **THEN** the editor opens for that Card

#### Scenario: While joining
- **WHEN** joining mode is on and the user taps a Card
- **THEN** the Card is chosen and the editor does not open

### Requirement: Card on the Desk
A Card on the Desk SHALL show its title, its text (shortened when long), its handwriting scaled down to the Card's width (cut off when tall), up to five Items with a "+N más" line for the rest, the number of checked Items over the total when it has Items, a pin mark when pinned, and a clip when it is joined to a Purpose or is one. It SHALL be tinted with its Area's color. A finished Card SHALL show a "Llevala al frasco" chip in the accent color in place of the checked count, and SHALL stand out with the accent: a warmed fill, an accent border with a soft halo, its title in the accent and a seal with a check on its corner, with none of its content faded. Cards in the Jar SHALL NOT be shown on the Desk.

#### Scenario: Long checklist
- **WHEN** a Card has 7 Items, 2 of them checked
- **THEN** it shows the first 5 Items, "+2 más" and "2/7"

#### Scenario: Handwriting on the Card
- **WHEN** a Card has a title, text and handwriting
- **THEN** the Card shows the title, then the text, then the handwriting scaled down to the Card's width, then its Items

#### Scenario: Tall handwriting
- **WHEN** a Card's handwriting is much taller than it is wide
- **THEN** the Card shows its top part and fades it out, and the editor shows all of it

#### Scenario: Finished Card chip
- **WHEN** every Item of a Card is checked
- **THEN** the Card shows "Llevala al frasco" in the accent color instead of the checked count

#### Scenario: Chip goes away
- **WHEN** the user unchecks one Item of a finished Card
- **THEN** the chip is replaced by the checked count again

#### Scenario: A finished Card stands out
- **WHEN** a Card on the Desk is finished
- **THEN** its fill is warmed with the accent, it has an accent border with a soft halo, its title is in the accent, and a round seal with a check sits on its top-right corner, also when the Desk is zoomed out
- **AND** none of its content is faded

#### Scenario: A pinned finished Card
- **WHEN** a finished Card is also pinned
- **THEN** the pin mark moves to the left of the seal, and both stay visible

#### Scenario: The finish is celebrated once
- **WHEN** the user checks the last unchecked Item of a Card on the Desk
- **THEN** the Card grows a little and settles back, and the seal stamps onto its corner
- **AND** this does not play again when MTF reloads, nor when a Card becomes finished by removing an Item, nor at all under reduced motion

#### Scenario: A joined Card
- **WHEN** a Card with text and Items is joined to the Purpose "Viaje a Chile"
- **THEN** the Card shows its content as before, plus a clip with "Viaje a Chile"

#### Scenario: A finished joined Card
- **WHEN** a joined Card is finished
- **THEN** it shows both its clip and the "Llevala al frasco" chip, and only the chip uses the accent

### Requirement: Check Items on the Desk
The user SHALL be able to check and uncheck an Item by tapping its box on the Card on the Desk, without opening the editor, except while joining Cards, when the tap chooses the Card. Tapping the box SHALL never start moving the Card.

#### Scenario: Check from the Desk
- **WHEN** the user taps the box of an unchecked Item on a Card
- **THEN** the Item is checked and struck through, and the editor does not open

#### Scenario: Uncheck
- **WHEN** the user taps the box of a checked Item
- **THEN** the Item is unchecked

#### Scenario: While joining
- **WHEN** joining mode is on and the user taps the box of an unchecked Item
- **THEN** the Item stays unchecked and the Card is chosen

### Requirement: Drag a Card with the mouse
On PC the user SHALL move a Card by pressing on it and dragging more than a few pixels. While lifted, the Card SHALL look raised and follow the pointer. A click without movement SHALL open the editor instead. While joining Cards, dragging SHALL pan the Desk and a click SHALL choose the Card.

#### Scenario: Mouse drag
- **WHEN** the user presses on a Card and drags it 300 px to the right
- **THEN** the Card follows the pointer and stays where it is released

#### Scenario: Click opens
- **WHEN** the user clicks a Card without moving
- **THEN** the editor opens and the Card does not move

#### Scenario: While joining
- **WHEN** joining mode is on and the user drags with the mouse starting on a Card
- **THEN** the Desk pans and the Card does not move

### Requirement: Press and hold to drag on touch
On touch the user SHALL move a Card by pressing and holding it for about a third of a second, then dragging. A finger that moves before the hold completes SHALL pan the Desk instead. A short tap SHALL open the editor. While joining Cards, holding SHALL NOT lift the Card, a drag SHALL pan, and a tap SHALL choose the Card. Where supported, the device SHALL vibrate briefly when the Card is picked up.

#### Scenario: Hold then drag
- **WHEN** the user holds a finger on a Card until it lifts, then drags it
- **THEN** the Card moves with the finger and stays where it is released

#### Scenario: Quick swipe pans
- **WHEN** the user swipes quickly across a Card without holding first
- **THEN** the Desk pans and the Card does not move

#### Scenario: Tap opens
- **WHEN** the user taps a Card briefly
- **THEN** the editor opens

#### Scenario: While joining
- **WHEN** joining mode is on and the user holds a finger on a Card for a second, then drags
- **THEN** the Desk pans and the Card does not move
