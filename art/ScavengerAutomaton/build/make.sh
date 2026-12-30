#!/bin/sh
# Rebuild the Scavenger Automaton sample. Usage: sh build/make.sh   (BLENDER, PYTHON, CHROME optional)
set -e
cd "$(dirname "$0")/.."
B="${BLENDER:-blender} -b --factory-startup --disable-autoexec --python-exit-code 1"
PY="${PYTHON:-python}"
N=ScavengerAutomaton
$B -P build/01_build.py
$B $N.blend -P ../common/lod.py -- "$PWD/${N}_LOD1.glb" 0.45
$B -P build/03_check.py
node build/preview.cjs
node build/test.cjs
node build/test.cjs movie
r=review
$PY ../common/sheet.py $r/overview.jpg 4 420 $r/front.png=正面 $r/side.png=侧面 $r/back.png=背面 $r/angle.png=斜侧 $r/Move6.png=移动 $r/Attack8.png=攻击·蓄力 $r/Attack16.png=攻击·抬身 $r/Attack24.png=攻击·命中 $r/Attack36.png=攻击·收招 $r/Hit3.png=受击 $r/Death20.png=倒地 $r/Death54.png=倒地·结束
