# Spec Delta

## ADDED Requirements

### Requirement: A Purpose takes its group into the Jar
Putting a Purpose in the Jar, by dropping it on any Jar that accepts it or with "Llevar al frasco", SHALL put every Card joined to it on the Desk in the Jar too, in one step, wherever they are. Each Card SHALL keep its own Area and get or keep its own Card Win, as when it goes in alone. There SHALL be one "¡Al frasco!" toast, and no extra Win for the Purpose.

#### Scenario: Drag the Purpose
- **WHEN** "Viaje a Chile", with no Items, is joined by Pasajes (Trabajo) and Hotel (Vida), neither with unchecked Items, and the user drops "Viaje a Chile" on the Jar
- **THEN** the three Cards leave the Desk and the Jar's number goes up by three
- **AND** one toast reads "¡Al frasco!"

#### Scenario: From the editor
- **WHEN** the user opens that Purpose and activates "Llevar al frasco"
- **THEN** the editor closes and the three Cards are in the Jar

#### Scenario: Wins
- **WHEN** a group of a Purpose without Items, a finished Card already counted and a Card without Items goes into the Jar
- **THEN** two more Cards finished are counted: the Purpose and the Card without Items

#### Scenario: Some went in before
- **WHEN** Pasajes went into the Jar yesterday and the user puts its Purpose in today
- **THEN** Pasajes stays in the Jar, counted once, and is listed under the Purpose

#### Scenario: Another Area's Jar
- **WHEN** "Frasco por área" is on, the user drops a Purpose from Trabajo on Vida's small Jar and chooses Sí
- **THEN** the Purpose goes in as a Card of Vida, and each joined Card goes in with the Area it had

### Requirement: A group goes in whole or not at all
When the Purpose or any Card joined to it on the Desk has unchecked Items, the Jar SHALL refuse the Purpose, by drop and from the editor, and no Card of the group SHALL go in. The toast SHALL read "Todavía no" with the number of Items still to check in the group and, when they are not all in the Purpose, where they are: the Card's name, or how many Cards.

#### Scenario: Items left in one joined Card
- **WHEN** the user drops "Viaje a Chile" on the Jar while Valija has 2 unchecked Items
- **THEN** "Viaje a Chile" slides back, no Card goes in, and the toast reads "Todavía no" and "Te faltan 2 elementos en Valija"

#### Scenario: Items left in several Cards
- **WHEN** Valija has 2 unchecked Items and Hotel has 1, and the user drops their Purpose on the Jar
- **THEN** no Card goes in and the toast reads "Todavía no" and "Te faltan 3 elementos en 2 notas"

#### Scenario: Another Area's Jar
- **WHEN** a joined Card has unchecked Items and the user drops its Purpose on another Area's small Jar
- **THEN** it is refused without asking anything

### Requirement: A joined Card goes into the Jar alone
A joined Card that is not a Purpose SHALL go into the Jar by itself, by the same rules as any Card, leaving its Purpose and the rest of the group on the Desk. It SHALL stay joined while in the Jar.

#### Scenario: One Card of the group
- **WHEN** the user drops Pasajes, joined to "Viaje a Chile", on the Jar
- **THEN** only Pasajes goes in, and "Viaje a Chile" still shows "3 notas"

### Requirement: Devolver on a Purpose
"Devolver" on a Purpose SHALL put it back on the Desk together with every Card in the Jar joined to it, those that went in earlier included, in one step. Each SHALL go back inside its own Area, still joined, by the same Win rules as a single Card. The toast SHALL read "Volvieron al escritorio".

#### Scenario: The whole group returns
- **WHEN** "Viaje a Chile" (Recordar), Pasajes (Trabajo) and Hotel (Vida) are in the Jar, Pasajes since the day before, and the user activates "Devolver" on "Viaje a Chile"
- **THEN** the three are on the Desk, each inside its own Area, still joined, and none is in the Jar

## MODIFIED Requirements

### Requirement: Drop a Card on the Jar
When a dragged Card is released with its center over the Jar and the Card is finished or has no Items, the Jar SHALL accept it; a Purpose is accepted only together with its group. The Card SHALL shrink into the Jar and leave the Desk, a toast SHALL read "¡Al frasco!" with the things done in the last 7 days, and the wins counter SHALL bump. This SHALL work with the mouse and with press and hold on touch.

#### Scenario: Drop a finished Card
- **WHEN** the user drags a finished Card onto the Jar and releases it
- **THEN** the Card leaves the Desk and its Area's count drops by one
- **AND** a toast reads "¡Al frasco!" and "Ya van N cosas hechas en 7 días"

#### Scenario: Drop a Card without Items
- **WHEN** the user drops a Card that has only a title and text onto the Jar
- **THEN** the Jar accepts it

#### Scenario: Touch
- **WHEN** on a phone the user holds a finished Card until it lifts, drags it onto the Jar and lifts the finger
- **THEN** the Jar accepts it

#### Scenario: Drop a Purpose
- **WHEN** the user drops a Purpose whose joined Cards have no unchecked Items onto the Jar
- **THEN** the Jar accepts it with every one of them

### Requirement: Take a Card out of the Jar
Mis logros SHALL list every Card in the Jar, newest first, except that a Card whose Purpose is also in the Jar SHALL be listed under that Purpose, with no "Devolver" of its own. Each entry is shown with its title, its Area and when it went in ("hoy", "ayer", "hace N días"), and a "Devolver" (Take out) button. With no Card in the Jar it SHALL say that Cards dropped in the Jar show up there.

#### Scenario: List
- **WHEN** the Jar holds a Card from Trabajo put in yesterday, and the user opens Mis logros
- **THEN** the list shows that Card's title, "Trabajo · ayer" and "Devolver"

#### Scenario: Empty Jar
- **WHEN** the Jar is empty and the user opens Mis logros
- **THEN** the list reads "Cuando lleves una tarjeta al frasco, aparece acá."

#### Scenario: A group in the Jar
- **WHEN** "Viaje a Chile" is in the Jar with Pasajes, Valija and Hotel joined to it
- **THEN** the list shows one entry, "Viaje a Chile", with the three Cards under it, their Areas shown, and one "Devolver"

#### Scenario: A Card that went in alone
- **WHEN** Pasajes is in the Jar and its Purpose "Viaje a Chile" is on the Desk
- **THEN** Pasajes has its own entry, with a clip naming "Viaje a Chile" and its own "Devolver"

### Requirement: Devolver puts the Card back
"Devolver" SHALL put the Card back on the Desk inside its Area, still joined to its Purpose if it has one, drawn above the other Cards, and show "Volvió al escritorio". A finished Card SHALL keep its Card Win. A Card without Items SHALL lose the Card Win it got from the Jar.

#### Scenario: Take out a finished Card
- **WHEN** the user activates "Devolver" on a finished Card from Vida
- **THEN** the Card is back on the Desk inside Vida, on top, and the Cards finished count is unchanged

#### Scenario: Take out a Card without Items
- **WHEN** the user activates "Devolver" on a Card without Items
- **THEN** the Card is back on the Desk and one Card finished less is counted

#### Scenario: Take out a joined Card
- **WHEN** Pasajes is in the Jar, its Purpose is on the Desk, and the user activates "Devolver" on Pasajes
- **THEN** only Pasajes is back on the Desk, and it shows its Purpose's clip
