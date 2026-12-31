# Sunspell logo

A sun rising over a cloud. It uses the same flat shapes as the weather tiles, and the cloud is cut away around the sun
so the two never touch.

| File | Use |
| --- | --- |
| `horizontal.svg` | Default: headers, documents, share images |
| `symbol.svg` | The mark alone, from 16 px up |
| `*-reversed.svg` | On dark backgrounds: white cloud, coral sun |
| `*-black.svg`, `*-white.svg` | One colour: print, or on photos and coloured tiles |
| `app-icon.svg` | The mark on a lime tile, with rounded corners |
| `app-icon-square.svg` | The same with square corners, for iOS and Android, which cut their own |

`build.py` also writes `public/favicon.svg` and `src/assets/Logo.tsx`. The PNG and ICO files in `public/` are renders of
`symbol.svg` and the two app icons, so render them again if the mark changes.

## Rules

- **Space:** keep half the sun's width clear on every side.
- **Colour:** black `#000` or white `#FFF` for the cloud and the name, coral `#FA8E66` for the sun, lime `#C4F041` for the
  icon tile.
- **Type:** Host Grotesk at weight 620, tracked −4.5%, outlined.
- **Don't** recolour the sun (except in the one-colour files), move it away from the cloud, or add gradients, shadows or
  outlines.

Nobody has checked the mark for trademark conflicts.
