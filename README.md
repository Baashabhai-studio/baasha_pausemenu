# baasha_pausemenu — Baasha Studio

Royal gold pause menu for any QBCore or ESX FiveM server. Set your server name and Discord in `config.lua`. Works alone; if `baasha_theme` is running it follows the server theme.
Plain HTML + CSS + vanilla JS (no build step, Chromium 103 safe), plus the small
Lua side that feeds it.

```
baasha_pausemenu/
├─ fxmanifest.lua
├─ config.lua          # Discord invite, rules, job lists, open key
├─ client.lua          # open/close, player data, NUI callbacks
├─ server.lua          # live players/police/EMS stats + disconnect
└─ html/
   ├─ index.html
   ├─ style.css
   ├─ script.js
   └─ img/logo.png     # placeholder crest — drop your own logo here
```

## Install

1. Copy the `baasha_pausemenu` folder into your `resources` folder.
2. `ensure baasha_pausemenu` in `server.cfg`.
3. Press **ESC** (or **P**, or run `/pausemenu`) in game once your character is loaded.
   An extra key can be set with `Config.OpenKey` in `config.lua`.
4. Remove or stop any other pause-menu resource, so two menus do not open on ESC.

If your server already opens the pause menu another way, just call the export:

```lua
exports['baasha_pausemenu']:open()
```

The Lua side only talks to the page through the contract below, so if you keep
your own `client.lua` from another pause-menu resource, it will keep working —
only `html/index.html`, `html/style.css` and `html/script.js` need to be copied in.

## NUI contract (unchanged)

Page → Lua (`POST https://<resource>/<name>`, JSON body, answers with JSON):

| name | when | answer |
|---|---|---|
| `resume` | menu closed (Resume / ESC / click) | `'ok'` |
| `map` | Map button (also posts `resume`) | `'ok'` |
| `settings` | Settings button (also posts `resume`) | `'ok'` |
| `hudsettings` | HUD Settings button (also posts `resume`) | `'ok'` |
| `rules` | Rules popup opens | `[{ title, text }]` |
| `discord` | Discord popup opens | `'discord.gg/…'` |
| `disconnect` | “Yes, disconnect” | `'ok'` + server kick |

Lua → page (`window.postMessage`):

```js
{ action: 'open', data: {
    name, citizenid, phone, serverId, jobLabel, jobGrade, jobOnDuty,
    gangLabel, showGang, cash, bank, gameHour, gameMinute,
    server: { players, maxPlayers, police, ems }
} }
{ action: 'serverInfo', server: { players, maxPlayers, police, ems } }
{ action: 'close' }
```

`data` may be `{}` (character not loaded) — the page shows `--` everywhere and
never errors. The gang row hides when `showGang` is false or the label is `none`.

## Notes

- **Logo** — `html/img/logo.png` is a generated placeholder crest (1024×1024,
  transparent). Replace it with your real square logo, same path, and it is used
  as-is; if the file is missing the page falls back to a gold crown icon.
- **Demo mode** — opening `html/index.html` in Chrome (no `GetParentResourceName`)
  auto-fills demo data so you can design without a server.
- **Clipboard** — FiveM/CEF has no `navigator.clipboard`, so the Discord “Copy”
  button uses a hidden `<textarea>` + `document.execCommand('copy')`.
- **HUD Settings** — `client.lua` fires `baasha_hud:openSettings`; point that at
  your HUD resource.
- **Map / Settings** — use `ActivateFrontendMenu(GetHashKey('FE_MAP_BIG'))` and
  `FE_OPTIONS`; adjust if your server opens them differently.
- **Colours** — every colour is a CSS variable at the top of `style.css`.


## More from Baasha Studio

- Website and more free scripts: https://www.baashabhai.com
- Custom scripts, maps and full FiveM servers: https://www.baashabhai.com/custom-builds
- Discord (support): https://discord.gg/WNQPjS4Hct
