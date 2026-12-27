# UI boards

Copied on 2026-12-26 from the [design file](https://claude.ai/artifact/U6V9RumoSoReARjMHRxH6A). The `.dc.html` files need its `support.js` runtime, which is not here, so read them as HTML and CSS reference. To see a board, open the design file, or the PNG (2x size) of Settings.

`App.dc.html` is the whole interface: layout, sizes, SVG icon paths, copy and behavior. The other boards only set its props.

| Board                     | Picture                | Shows                       |
| ------------------------- | ---------------------- | --------------------------- |
| `Graphite.dc.html`        | in the design file     | Dark                        |
| `Light.dc.html`           | in the design file     | Light                       |
| `GraphiteBlurred.dc.html` | in the design file     | Dark, 74% opacity, blur 49  |
| `BlurredLight.dc.html`    | in the design file     | Light, 74% opacity, blur 49 |
| `EditLink.dc.html`        | in the design file     | Editing a link              |
| `Settings.dc.html`        | `SettingsGraphite.png` | Settings, in dark           |

The app icons and the pictures that show them are only in the design file, because most companies don't allow their logos in a public repository.

- Graphite is the dark theme. The backgrounds not chosen (Charcoal, Midnight, Pine, Black, brown) are still the `data-tone` rules and `grounds` in `App.dc.html`.
- In light, panels drop from 58% to 40% white when opacity is under 100 (`data-glass`).
- The colored circles top left stand for the real macOS window buttons.
- The terminal is a mock. `PLAN.md` section 7 describes the real one.
- The pictures show terminal text in a substitute font. The design uses JetBrains Mono.
