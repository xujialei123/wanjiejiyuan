#!/bin/sh
# Rebuild the Starblade sample. Usage: sh build/make.sh   (BLENDER, PYTHON, CHROME optional)
set -e
cd "$(dirname "$0")/.."
B="${BLENDER:-blender} -b --factory-startup --disable-autoexec --python-exit-code 1"
PY="${PYTHON:-python}"
$B -P build/01_form.py -- final
$PY build/05_measure.py final
$B -P build/01_form.py -- rig
$B Starblade.blend -P ../common/lod.py -- "$PWD/Starblade_LOD1.glb" 0.4
$B -P build/06_check.py
node build/preview.cjs
node build/test.cjs
node build/test.cjs movie
$PY ../common/sheet.py review/expressions.jpg 5 300 review/expr_None.png=平静 review/expr_Blink.png=眨眼 review/expr_Determined.png=坚定 review/expr_Shout.png=呐喊 review/expr_Smile.png=微笑
$PY ../common/sheet.py review/motion.jpg 4 450 review/close_Run3.png=Run3 review/close_Run9.png=Run9 review/close_Slash17.png=Slash17 review/close_Slash20.png=Slash20
rm review/expr_*.png review/close_*.png
