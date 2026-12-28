# Spec Delta

## MODIFIED Requirements

### Requirement: A new Card counts as a note written
When the editor of a newly created Card closes and the Card is kept, MTF SHALL record one note written. A Purpose the user names while joining Cards SHALL count as one too. Notes written SHALL be shown on their own and SHALL NOT be counted as things done. Editing an existing Card SHALL NOT record a note.

#### Scenario: Write a new Card
- **WHEN** the user creates a Card, types a title and closes the editor
- **THEN** one more note written is counted and the things done stay the same

#### Scenario: A new Card left empty
- **WHEN** the user creates a Card and closes the editor without writing anything
- **THEN** no note written is counted

#### Scenario: Edit an old Card
- **WHEN** the user opens an existing Card, changes its text and closes the editor
- **THEN** no note written is counted

#### Scenario: Name a new Purpose
- **WHEN** the user joins two Cards and types "Viaje a Chile" as what they go together for
- **THEN** one more note written is counted and the things done stay the same

#### Scenario: Join to a Card that exists
- **WHEN** the user joins Cards to one of them or to an existing Purpose
- **THEN** no note written is counted

### Requirement: Mis logros by Area
While "Frasco por área" is on, Mis logros SHALL offer a filter with "Todas" (EN "All") and one choice per Area, each with its color and name. It SHALL open on "Todas" from the wins counter and the Desk's Jar. With an Area chosen, every number and list in the sheet SHALL count that Area only, except that a group in the Jar with any Card of that Area SHALL be listed whole, since "Devolver" brings all of it back. While the option is off, Mis logros SHALL show no filter and count every Area.

#### Scenario: Filter shown with the option
- **WHEN** the option is on and the user opens Mis logros from the wins counter
- **THEN** the filter shows "Todas" chosen, followed by every Area

#### Scenario: No filter without the option
- **WHEN** the option is off and the user opens Mis logros
- **THEN** no Area filter is shown and every Win is counted

#### Scenario: One Area
- **WHEN** the last 7 days hold 3 things done in Trabajo and 2 in Vida, and the user chooses Vida in the filter
- **THEN** the main number is 2, the bars, the best day and the total since you started count Vida's Wins only, and the Jar list shows only Vida's Cards and the groups that have one

#### Scenario: Back to all
- **WHEN** the user chooses "Todas" again
- **THEN** the main number is 5

#### Scenario: The counter stays global
- **WHEN** the user has chosen Vida in Mis logros
- **THEN** the wins counter in the floating tools still shows the things done in every Area

#### Scenario: A quiet Area
- **WHEN** the user chooses an Area with nothing done in the last 7 days
- **THEN** Mis logros reads "Los días tranquilos también cuentan." and shows no warning

#### Scenario: A group with Cards of several Areas
- **WHEN** a Purpose of Recordar is in the Jar with Pasajes (Trabajo) and Hotel (Vida), and the user chooses Vida in the filter
- **THEN** the Jar list shows the Purpose with both Cards under it, and the numbers count Hotel's Wins only
