# 万界纪元 · 男性星刃使样模 P01

**第七轮独立样模，待用户验收。** 线上仍为 0.15.0。样模目录不进入游戏构建。本轮把肩甲改成向上收尖的翼片，并重做衣服、围巾、金属、头发和皮肤的颜色。正面轮廓 IoU 为 0.8902，低于上一轮，因为肩甲外形优先于分数。

## 审阅入口

下载 [Preview.html](Preview.html) 在启用 WebGL 2 的浏览器打开。文件内嵌 GLB 和 Three.js，无需登录、联网或启动游戏。拖动旋转，滚轮或双指缩放。可选原始姿态、待机、跑动和斩击，支持暂停、慢放和拖动时间轴。右侧可切换表情；“自动”模式下待机眨眼、跑动坚定、斩击呐喊。

[原头像](Portrait.png) · [原创三视图](Design.png) · [Blender 主文件](Starblade.blend) · [GLB](Starblade.glb) · [LOD1](Starblade_LOD1.glb) · [动作视频](review/Starblade_motion.mp4) · [前后对比](review/before_after.jpg) · [检查结果](review/check.json) · [进度记录](../../docs/星刃使样模进度.md)

![离线预览](review/ui.png)

| 正面 | 侧面 | 背面 |
|---|---|---|
| ![](review/v0.png) | ![](review/v2.png) | ![](review/v4.png) |

![正交对比](review/final-compare.jpg)

![表情](review/expressions.jpg)

![动作关键帧](review/motion.jpg)

## 规格与实测

| 项目 | 数值 |
|---|---|
| 轮廓 IoU（正 / 侧 / 背） | 0.8902 / 0.8934 / 0.8544。三个视角都尚未达到 0.90 |
| 三角形 | LOD0 49,986；LOD1 19,963（约 40%） |
| 骨骼与网格 | 41 根骨骼（含 6 个挂点），20 个网格 |
| 动画（30 fps） | Idle 72 帧、Run 16 帧、Slash 44 帧 |
| 斩击接触 | 第 18 帧（从 0 起算，Blender 时间轴第 19 帧，0.6 秒），仅作视觉参考 |
| 表情形态键 | Blink、Determined、Shout、Smile，位于 Face 网格，LOD1 不含 |
| 挂点 | SOCKET_ground、head、chest、weapon、blade_base、blade_tip |

形态键没有烘焙进动画，由预览页或使用方驱动。原始姿态下剑尖低于地面约 4.7 厘米，预览页在该姿态隐藏剑。

## 从源码重建

在本目录运行。需要 Blender 4.5.17 LTS、build/calibration.blend、装有 Pillow、NumPy、SciPy 的 Python 3、Node.js 22、ffmpeg 和 Chrome。esbuild 与 playwright-core 沿用仓库根目录的开发依赖。Three.js 在本目录独立安装。

```sh
npm install --no-save --no-package-lock --prefix . three@0.180.0
CHROME=/usr/local/bin/google-chrome sh build/make.sh
```

`BLENDER`、`PYTHON`、`CHROME` 可指定可执行文件。分步命令见 [build/make.sh](build/make.sh)：

- `01_form.py`、`02_detail.py`：形体、服饰、发束与表情。
- `03_publish.py`、`04_motion.py`：网格、形态键、骨架、动作与导出。
- `05_measure.py`：轮廓测量，与上一轮完全相同。
- `06_check.py`：把 GLB 回导到空场景，检查结构、接地和穿插，失败时返回非零。
- `preview.cjs`、`test.cjs`：生成预览页、截图和视频。

共用的检查、降面和截图工具在 [../common](../common/)。重建会覆盖同名输出。`review/block*`、`review/form*` 是提交 b7f3924 的历史结果，当前脚本不再生成；`review/before_after.jpg` 也只制作一次。材质为顶点色，预览页着色与 Blender 工作台不同。许可见 [Three-LICENSE.txt](Three-LICENSE.txt)。
