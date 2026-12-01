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

# 2b. The universe: the flying pose, the two diorama scenes, the portal and the contact planets.
mkdir -p assets/scenes assets/planets
node tools/cutout.mjs pose art-source/blan-ride.jpg assets/mascot/ride.webp
for n in planet moon behind; do
  node tools/cutout.mjs pose "art-source/blan-$n.jpg" "assets/scenes/$n.webp"
  magick "assets/scenes/$n.webp" -resize '1300x1500>' -quality 86 -define webp:alpha-quality=95 "assets/scenes/$n.webp"
done
magick art-source/portal.jpg -strip -quality 82 assets/scenes/portal.webp
# The arcade loading screen: cabinet re-toned, cream lockers, stickers recoloured with very little blue.
mkdir -p assets/loader
node tools/cutout.mjs pose art-source/arcade-cabinet.jpg assets/loader/cabinet.webp
magick assets/loader/cabinet.webp -channel RGB -colorspace Gray -colorspace sRGB -level '0%,92.5%' +level-colors '#0a090e,#fff4dc' +channel -resize '1100x>' -quality 86 -define webp:alpha-quality=95 assets/loader/cabinet.webp
magick -size 1x100 'gradient:#a89d87-#f2ead9' -size 1x156 'gradient:#f2ead9-#fffefb' -append "$TMP/cream-clut.png"
magick art-source/arcade-lockers.jpg -colorspace Gray -level '0%,68%' -colorspace sRGB "$TMP/cream-clut.png" -clut -resize '1920x>' -strip -quality 76 assets/loader/lockers.webp
node tools/cutout.mjs sheet art-source/arcade-stickers.jpg "$TMP/slaps" 3 2
node tools/slaps.mjs "$TMP/slaps" assets/loader
node tools/runner.mjs art-source/arcade-runner.jpg assets/loader/runner.png
# Blan inviting you in (homepage).
node tools/invite.mjs art-source/blan-invite.jpg assets/mascot/invite.webp
# The desktop cursor set, drawn in tools/cursors.mjs (needs Google Chrome).
node tools/cursors.mjs
# Footer: the pointing pose for the back-to-top button.
node tools/cutout.mjs pose art-source/blan-upup.jpg assets/mascot/upup.webp
magick assets/mascot/upup.webp -resize '520x>' -quality 88 -define webp:alpha-quality=95 assets/mascot/upup.webp
# The playground glimpsed through the homepage door.
magick art-source/playground.jpg -resize '1000x>' -strip -quality 82 assets/scenes/playground.webp
node tools/cutout.mjs sheet art-source/planets.jpg assets/planets 3 2
i=1
for n in email instagram behance linkedin whatsapp earth; do mv "assets/planets/s$i.webp" "assets/planets/$n.webp"; i=$((i+1)); done
for f in assets/planets/*.webp; do magick "$f" -resize '460x460>' -quality 86 -define webp:alpha-quality=95 "$f"; done

# 2c. Work experience: the traveller pose and four miniature workplaces.
mkdir -p assets/places
node tools/cutout.mjs pose art-source/blan-travel.jpg assets/scenes/traveler.webp
magick assets/scenes/traveler.webp -resize '900x1300>' -quality 86 -define webp:alpha-quality=95 assets/scenes/traveler.webp
# the generator painted shadows onto the key colour: repaint them flat first
magick art-source/places.jpg \( -clone 0 -fill '#ff00ff' -colorize 100 \) \( -clone 0 -fx '(min(r,b)-g)>0.22 && abs(r-b)<0.3 && g<0.28 ? 1 : 0' \) -composite "$TMP/places.png"
node tools/cutout.mjs sheet "$TMP/places.png" assets/places 2 2
i=1
for n in studio social web print; do mv "assets/places/s$i.webp" "assets/places/$n.webp"; i=$((i+1)); done
for f in assets/places/*.webp; do magick "$f" -resize '520x520>' -quality 86 -define webp:alpha-quality=95 "$f"; done

# 2d. One pose per role for the experience cards.
mkdir -p assets/roles
for n in studio social web print; do
  node tools/cutout.mjs pose "art-source/role-$n.jpg" "assets/roles/$n.webp"
  magick "assets/roles/$n.webp" -resize '800x1100>' -quality 86 -define webp:alpha-quality=95 "assets/roles/$n.webp"
done

# 2e. The price list mascot, leaning over the offer card.
node tools/cutout.mjs pose art-source/blan-price.jpg assets/scenes/price.webp
magick assets/scenes/price.webp -resize '700x700>' -quality 86 -define webp:alpha-quality=95 assets/scenes/price.webp

# 2f. Contact: Blan on the red full stop, and the red-and-cream channel icons.
node tools/cutout.mjs pose art-source/blan-dot.jpg assets/scenes/dot.webp
magick assets/scenes/dot.webp -resize '1100x1400>' -quality 86 -define webp:alpha-quality=95 assets/scenes/dot.webp
mkdir -p assets/reach
node tools/cutout.mjs sheet art-source/reach-icons.jpg assets/reach 3 2
i=1
for n in email instagram behance linkedin whatsapp pin; do mv "assets/reach/s$i.webp" "assets/reach/$n.webp"; i=$((i+1)); done
for f in assets/reach/*.webp; do magick "$f" -resize '420x420>' -quality 86 -define webp:alpha-quality=95 "$f"; done

# 2g. Contact dial: the portrait in the hub and the lifted handset.
node tools/cutout.mjs pose art-source/blan-call.jpg assets/scenes/call.webp
magick assets/scenes/call.webp -resize '640x640>' -quality 86 -define webp:alpha-quality=95 assets/scenes/call.webp
magick art-source/handset.jpg \( -clone 0 -fill '#ff00ff' -colorize 100 \) \( -clone 0 -fx '(min(r,b)-g)>0.2 && abs(r-b)<0.34 && g<0.4 ? 1 : 0' \) -composite "$TMP/handset.png"
node tools/cutout.mjs pose "$TMP/handset.png" assets/scenes/handset.webp
magick assets/scenes/handset.webp -resize '1000x700>' -quality 86 -define webp:alpha-quality=95 assets/scenes/handset.webp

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

# 5b. Blan riding the paintbrush over the portal, as a shareable loop.
magick -size 640x480 xc:'#0b0f2b' \( art-source/portal.jpg -resize 520x520 \) -gravity center -compose screen -composite "$TMP/space.png"
magick assets/mascot/ride.webp -resize 400x "$TMP/ride.png"
i=0
while [ "$i" -lt 16 ]; do
  set -- $(awk -v i="$i" 'BEGIN { a = i / 16 * 6.28318; printf "%d %d %.2f", 18 * cos(a), 16 * sin(a), 3.5 * sin(a + 1.2) }')
  magick "$TMP/space.png" \( "$TMP/ride.png" -background none -rotate "$3" \) -gravity center -geometry "$(printf '%+d%+d' "$1" "$2")" -composite "$TMP/fly-$(printf '%02d' "$i").png"
  i=$((i+1))
done
magick -loop 0 -delay 7 "$TMP"/fly-*.png -resize 480x -layers Optimize assets/gif/blan-fly.gif

# 6. Favicon and social card.
magick assets/mascot/jeans.webp -crop 560x560+200+0 +repage -resize 180x180 assets/favicon.png
magick assets/story/story-4.webp -resize 1200x630^ -gravity center -extent 1200x630 -quality 84 assets/social.jpg

echo "assets rebuilt"
