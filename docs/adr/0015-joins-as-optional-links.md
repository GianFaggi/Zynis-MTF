# Joins are an optional link on the joined Card, resolved when read

Cards that serve one purpose can be joined, whatever Area they sit in (#56). The Purpose is an ordinary Card; every other Card of the group points at it with one optional field:

```ts
interface Card {
  /* … */
  purposeId?: string     // the Card this one is joined to; missing = none
  clipColor?: AreaColor  // on a Purpose: the color of its group's clip
}
```

- **Nothing marks a Purpose.** A Card is one while some other Card resolves to it. Its title is read from it, so a rename shows everywhere with no write.
- **Links are resolved when read, never repaired.** `resolveJoins(cards)` (`src/desk/joins.ts`) is the only reader of `purposeId`. A link to a missing Card, or to itself, reads as none. A chain (`a → A → B`) reads as everyone joined to its end. A cycle, which only two offline devices can make, reads as everyone joined to the smallest id in it. MTF itself never writes a chain or a cycle.
- **The clip color is stored on the Purpose**, written once when a Card becomes one. Without a valid one, `clipColorOf` derives it from the id.
- **No `SCHEMA_VERSION` bump**, for the reasons of [ADR 0013](0013-handwriting-as-optional-ink.md): a missing field reads as not joined, and an older deploy carries unknown fields along.

We chose this because sync decides Card by Card and the newest change wins whole ([ADR 0012](0012-session-sync-of-opaque-records.md)). A join must touch as few Cards as possible, and every device must reach the same answer from the same Cards without writing anything. Two devices that add different Cards to one Purpose write different records, so both joins survive.

## Considered Options

- **A list of ids on the Purpose**: rejected. Two devices adding Cards would overwrite each other's list.
- **A `Group` entity**: rejected. The deployed API refuses an unknown record `kind`, and it would need its own Backup section, for something the user sees as a Card.
- **A shared label on every Card**: rejected. The Purpose has to be a Card that can be finished and put in the Jar, and a rename would rewrite the whole group.
- **Repairing links after a merge**, as `repairDesk` does with Areas: rejected. A repair bumps `updatedAt` and could beat a newer edit of the same Card still waiting on another device.
- **Counting a link only when its target has no Purpose itself**: rejected. After two offline joins it would drop exactly the reminders the user made on one of the devices.
- **Deriving the color from the id alone**: rejected. With three groups, about one Desk in four would have two of the same color.

## Consequences

- The field name and its meaning are hard to change: they are in stored Desks, Backups and synced records. A Card with several Purposes would need a new field.
- Deleting a Purpose writes nothing to its Cards. Their links point nowhere and read as loose; if the Purpose survives a merge after all, they are joined again.
- After a synced chain `a → A → B`, deleting `B` leaves `a` joined to `A`. That was the user's own join.
- An older deploy ignores joins: it can put a Purpose in the Jar without its group, or take it out alone. Every such mix is a valid state, and Devolver on the Purpose gathers it again.
- A Backup accepts a `purposeId` that points at no Card of the file.
