# Spec Delta

## MODIFIED Requirements

### Requirement: What travels
Sync SHALL carry every Area, every Card (on the Desk and in the Jar, with its Items and its handwriting, each stroke with its color and width, the Purpose it is joined to and its clip color) and every Win of the signed-in Account. It SHALL NOT carry device settings: the language, the theme, Mi disposición, Frasco por área, Escritura a mano, the pens, Traer lo nuevo al entrar, the Welcome Card flag, the install nudge, the News already seen and the session stay on each device.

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

#### Scenario: Joined Cards reach the other device
- **WHEN** the user joins three Cards on the phone, leaves MTF, and then opens MTF on the PC with the same Account
- **THEN** the PC shows them joined to the same Purpose, with the same clip color

#### Scenario: Two devices add to the same Purpose
- **WHEN** the phone and the PC, both offline, each join a different Card to "Viaje a Chile", and both sync
- **THEN** both Cards are joined to it on every device

#### Scenario: The News seen stays on each device
- **WHEN** the user closes "Lo nuevo en MTF" on the phone and then opens the same version of MTF on the PC
- **THEN** the PC still shows its own notice
