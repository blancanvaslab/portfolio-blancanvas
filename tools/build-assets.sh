#!/bin/sh
# Rebuild everything in assets/ from the original character art and art-source/.
# Needs: ImageMagick, node.
set -e
cd "$(dirname "$0")/.."
mkdir -p assets/mascot assets/work assets/story assets/stickers assets/gif
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# 1. The two original character references (already transparent, only converted).
magick "Karakter/Karakter Kartun dengan Jeans Sobek.png" -quality 90 -define webp:alpha-quality=100 assets/mascot/jeans.webp
magick "Karakter/Pria Bergaya Bertopi dan Celana Krem.png" -background none -gravity north -extent 941x1672 -quality 90 -define webp:alpha-quality=100 assets/mascot/cream.webp

# 2. Generated poses.
for p in paint think wow jump sit fly phone; do
  node tools/cutout.mjs pose "art-source/blan-$p.jpg" "assets/mascot/$p.webp"
done
# The two wave frames share one crop box so they can be flipped in place.
for p in wave wave-b; do
  node tools/cutout.mjs pose "art-source/blan-$p.jpg" "$TMP/$p.png" keep
done
BOX="$(magick "$TMP/wave.png" "$TMP/wave-b.png" -background none -flatten -format '%@' info:)"
for p in wave wave-b; do
  magick "$TMP/$p.png" -crop "$BOX" +repage -quality 88 -define webp:alpha-quality=95 "assets/mascot/$p.webp"
done
node tools/cutout.mjs sheet art-source/stickers.jpg assets/stickers 3 3
node tools/cutout.mjs sheet art-source/tools3d.jpg assets/tools 3 2
i=1
for n in pencil tube scissors brush swatches splat; do mv "assets/tools/s$i.webp" "assets/tools/$n.webp"; i=$((i+1)); done
for f in assets/tools/*.webp; do magick "$f" -resize '520x520>' -quality 86 -define webp:alpha-quality=95 "$f"; done
magick art-source/sky.jpg -resize '2200x>' -strip -quality 80 assets/sky.webp

# 3. Blink layer: only the two lenses are taken from the generated frame, so the
#    rest of the face stays pixel-identical to the original character.
magick art-source/blan-blink-head.jpg -resize 420x420 "$TMP/eyes.png"
magick -size 420x420 xc:black -fill white \
  -draw "ellipse 220,157 37,36 0,360" -draw "ellipse 308,153 29,34 0,360" \
  -blur 0x1.4 "$TMP/mask.png"
# Keep the patch off any magenta, and off pixels where the original is see-through.
magick "$TMP/eyes.png" -alpha set -fuzz 28% -transparent '#ff00ff' -alpha extract "$TMP/notbg.png"
magick "Karakter/Karakter Kartun dengan Jeans Sobek.png" -crop 420x420+240+80 +repage -alpha extract "$TMP/orig-alpha.png"
magick "$TMP/mask.png" "$TMP/notbg.png" -compose multiply -composite "$TMP/orig-alpha.png" -compose multiply -composite "$TMP/mask2.png"
magick "$TMP/eyes.png" "$TMP/mask2.png" -alpha off -compose CopyOpacity -composite "$TMP/patch.png"
magick -size 941x1672 xc:none "$TMP/patch.png" -geometry +240+80 -compose over -composite \
  -quality 92 -define webp:alpha-quality=100 assets/mascot/blink.webp

# 4. Portfolio and story art.
for f in art-source/poster-*.jpg art-source/pack-*.jpg art-source/id-*.jpg art-source/char-*.jpg art-source/mag-*.jpg; do
  magick "$f" -resize '1100x1400>' -strip -quality 82 "assets/work/$(basename "$f" .jpg).webp"
done
for f in art-source/story-*.jpg; do
  magick "$f" -resize '1400x1400>' -strip -quality 82 "assets/story/$(basename "$f" .jpg).webp"
done

# 5. Shareable GIFs (blink and wave).
magick assets/mascot/jeans.webp assets/mascot/blink.webp -compose over -composite "$TMP/closed.png"
for pair in "open:assets/mascot/jeans.webp" "shut:$TMP/closed.png"; do
  magick "${pair#*:}" -background white -flatten -crop 720x720+110+0 +repage -resize 480x480 "$TMP/${pair%%:*}.png"
done
magick -loop 0 -delay 220 "$TMP/open.png" -delay 12 "$TMP/shut.png" -delay 90 "$TMP/open.png" \
  -delay 10 "$TMP/shut.png" -delay 14 "$TMP/open.png" -delay 10 "$TMP/shut.png" -layers Optimize assets/gif/blan-blink.gif
for f in wave wave-b; do
  magick "assets/mascot/$f.webp" -background '#ffc414' -flatten -resize x600 -gravity center -extent 420x640 "$TMP/$f.png"
done
magick -loop 0 -delay 22 "$TMP/wave.png" "$TMP/wave-b.png" -layers Optimize assets/gif/blan-wave.gif

# 6. Favicon and social card.
magick assets/mascot/jeans.webp -crop 560x560+200+0 +repage -resize 180x180 assets/favicon.png
magick assets/story/story-4.webp -resize 1200x630^ -gravity center -extent 1200x630 -quality 84 assets/social.jpg

echo "assets rebuilt"
