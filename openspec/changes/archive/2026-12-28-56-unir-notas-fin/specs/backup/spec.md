# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
