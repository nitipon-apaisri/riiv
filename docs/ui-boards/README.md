# UI boards

Copied on 2026-12-26 from the [design file](https://claude.ai/artifact/U6V9RumoSoReARjMHRxH6A). The `.dc.html` files need its `support.js` runtime, which is not here, so read them as HTML and CSS reference. To see a board, open its PNG (2x size) or the design file.

`App.dc.html` is the whole interface: layout, sizes, SVG icon paths, copy and behavior. The other boards only set its props.

| Board                     | Picture                | Shows                       |
| ------------------------- | ---------------------- | --------------------------- |
| `Graphite.dc.html`        | `Graphite.png`         | Dark                        |
| `Light.dc.html`           | `Light.png`            | Light                       |
| `GraphiteBlurred.dc.html` | `GraphiteBlurred.png`  | Dark, 74% opacity, blur 49  |
| `BlurredLight.dc.html`    | `BlurredLight.png`     | Light, 74% opacity, blur 49 |
| `EditLink.dc.html`        | `EditLink.png`         | Editing a link              |
| `Settings.dc.html`        | `SettingsGraphite.png` | Settings, in dark           |

`icons/` holds the app icons from [svgl](https://svgl.app/). `-light` and `-dark` name the theme each one goes with. TablePlus, Rectangle and ripgrep are not on svgl; their icons are the `glyphs` paths in `App.dc.html`.

- Graphite is the dark theme. The backgrounds not chosen (Charcoal, Midnight, Pine, Black, brown) are still the `data-tone` rules and `grounds` in `App.dc.html`.
- In light, panels drop from 58% to 40% white when opacity is under 100 (`data-glass`).
- The colored circles top left stand for the real macOS window buttons.
- The terminal is a mock. `PLAN.md` section 7 describes the real one.
- The PNGs show terminal text in a substitute font. The design uses JetBrains Mono.
