#!/bin/sh
# From the repository root. Each group of four cells occupies one row.
set -eu
frames=$(mktemp -d)
for fish in jack shark
do
  blender -b -t 6 -P scripts/abyss/swim.py -- "$fish" "$frames" 24
  montage "$frames"/"$fish"*.png -tile 4x6 -geometry +0+0 -background none -quality 83 "app/abyss/${fish}77.webp"
done
