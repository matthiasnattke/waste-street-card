<p align="center">
  <img src="https://raw.githubusercontent.com/matthiasnattke/waste-street-card/main/images/icon.png" alt="" width="96" height="96">
</p>

# Waste Street Card

<p align="center">
  <a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=matthiasnattke&repository=waste-street-card&category=plugin"><img src="https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5?style=for-the-badge&logo=homeassistant&logoColor=white" alt="Home Assistant Marketplace"></a>
  <a href="https://github.com/matthiasnattke/waste-street-card/releases/latest"><img src="https://img.shields.io/github/v/release/matthiasnattke/waste-street-card?style=for-the-badge&label=Release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/matthiasnattke/waste-street-card?style=for-the-badge" alt="License"></a>
  <a href="https://buymeacoffee.com/couch"><img src="https://img.shields.io/badge/Buy%20me%20a-coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

Your waste collection calendar as a little street scene: bins wait behind the fence, the bin that is due **rolls out to the kerb** the day before, and on collection day the truck drives by.

![Preview](images/preview.png)

- The **next collection is always on the left**.
- Works with **any calendar entity**: [Waste Collection Schedule](https://github.com/mampfes/hacs_waste_collection_schedule), an ICS calendar, or a local calendar.
- Headline in plain words: “Put out today: Paper (collection tomorrow)”.
- Bin types and colours are configurable; texts in **all languages of Home Assistant**.

## Installation

### 1. Home Assistant Marketplace (recommended)

1. Click the button below, or open **Settings > Marketplace** and search for **Waste Street Card**.
2. Click **Download** and confirm.
3. Reload the browser (in the app: pull down to refresh).
4. Edit a dashboard → **Add card** → search for **Waste Street Card**. It starts with an example config.

<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=matthiasnattke&repository=waste-street-card&category=plugin"><img src="https://my.home-assistant.io/badges/marketplace_repository.svg" alt="Open your Home Assistant instance and open this repository in the Marketplace."></a>

> [!TIP]
> Updates then appear under **Settings > Updates**, next to the Home Assistant updates.

### 2. Manual installation

1. Download [`waste-street-card.js`](https://github.com/matthiasnattke/waste-street-card/raw/main/waste-street-card.js) and, for languages other than English and German, [`waste-street-card-lang.js`](https://github.com/matthiasnattke/waste-street-card/raw/main/waste-street-card-lang.js).
2. Copy both to the same folder, `<config>/www/`. Only the first one is added as a resource.
3. **Settings > Dashboards** → ⋮ → **Resources** → add `/local/waste-street-card.js` as *JavaScript module*.
4. Reload the browser.

## Options

All common options can be set in the **visual editor**. Only your own bin list (`types`) still need the code editor. From Home Assistant 2026.6 on, the card is also **suggested** when you add a card *by entity* and pick a waste collection calendar.

| Option | Description |
|---|---|
| `entity` | Calendar entity (required) |
| `title` | Card title (`''` hides it) |
| `days` | How many days to look ahead (default 60) |
| `exclude` | Bin types to hide, e.g. `[bio]` |
| `types` | Own bin list, see below |

Default bin types (the `match` is a case-insensitive regular expression tested against the event title):

| key | matches | colour |
|---|---|---|
| `bio` | bio, organic, compost, garden | brown |
| `paper` | papier, paper, pappe, cardboard | blue |
| `recycling` | gelb, wertstoff, verpackung, recycl, packaging, plastic | yellow |
| `residual` | rest, general, residual, landfill, refuse | grey |

```yaml
type: custom:waste-street-card
entity: calendar.waste_collection
exclude: [bio]
```

Own types:

```yaml
types:
  - {label: Glass, match: 'glass|glas', body: '#2e8b57', lid: '#1f6b40'}
  - {label: Paper, match: paper, body: '#2f6fd0', lid: '#1f56ad'}
```

## Deutsch

Der Abfallkalender als Straßenszene: Die fällige Tonne rollt am Vortag an den Bordstein, am Abholtag fährt das Müllauto vorbei. Die nächste Tonne steht immer links. Funktioniert mit jedem Kalender, z. B. *Waste Collection Schedule*.

## Accessibility and languages

- Everything that can be tapped also works with the keyboard (Tab, Enter, Space) and shows a visible focus.
- Drawings and fields have names for screen readers.
- Animations stop when the system asks for reduced motion.
- Text contrast is checked in the light and dark default theme (WCAG AA).
- Bins are recognised by common German, English, French, Dutch, Italian, Spanish and Polish words in the event titles; use `types` for everything else. Dates and texts follow your Home Assistant profile.
- Texts are available in all 65 languages and variants Home Assistant offers. English and German are maintained by the author; the others were translated by an AI (Claude) and still need a native speaker's eye. **Something sounds odd? [Improving a translation](TRANSLATING.md) takes two minutes and no programming.**

![The card in Polish, Japanese, Hebrew and Greek](images/languages.png)

## ☕ Support this project

I build these cards in my free time. If one of them makes your dashboard nicer, you are welcome to buy me a coffee – completely voluntary, and thank you!

<a href="https://buymeacoffee.com/couch"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>

## License

MIT – see [LICENSE](LICENSE).
