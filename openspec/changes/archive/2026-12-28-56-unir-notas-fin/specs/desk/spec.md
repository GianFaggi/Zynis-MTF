# Spec Delta

## ADDED Requirements

### Requirement: The wordmark makes room
On a screen up to 340 px wide the wordmark SHALL show only "MTF", so it never touches the floating tools. "By Zynis" SHALL stay part of its accessible name, and SHALL show on every wider screen.

#### Scenario: The narrowest phone
- **WHEN** MTF is open on a 320 px wide screen while the sync sign shows
- **THEN** the wordmark reads "MTF" and does not touch the floating tools

#### Scenario: Any other phone
- **WHEN** MTF is open on a 360 px wide screen
- **THEN** the wordmark reads "MTF By Zynis"

## MODIFIED Requirements

### Requirement: Far zoom shows titles only
When zoomed out below 55%, every Card SHALL collapse to a large title, with its clip when it is joined to a Purpose or is one, so the Desk reads like a map. A Card without a title SHALL show its first line of text, or its Items joined when it has no text. A Card with none of them but with handwriting SHALL show its handwriting, scaled to the Card.

#### Scenario: Zoom out to see titles
- **WHEN** the user zooms out below 55%
- **THEN** each Card shows only its title in large type, and its clip if it has one, without its text or checklist

#### Scenario: Card without a title
- **WHEN** the user zooms out below 55% and a Card has no title but has text
- **THEN** that Card shows the first line of its text

#### Scenario: Card with only handwriting
- **WHEN** the user zooms out below 55% and a Card has only handwriting
- **THEN** that Card shows its handwriting filling the Card, not an empty title

#### Scenario: Handwriting under a title
- **WHEN** the user zooms out below 55% and a Card has a title and handwriting
- **THEN** that Card shows only its title, like any other Card

#### Scenario: Zoom back in
- **WHEN** the user zooms back in to 55% or more
- **THEN** Cards show their full content again

#### Scenario: A joined Card zoomed out
- **WHEN** the user zooms out below 55% and a Card is joined to a Purpose
- **THEN** that Card shows its title and a clip
