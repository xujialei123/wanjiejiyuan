# 万界纪元 · 男性星刃使样模 P01

**阶段存档，待验收。** 线上仍为 0.15.0。没有改变游戏运行代码、发行包或模型加载器。

## 审阅入口

下载 [Preview.html](Preview.html) 在启用 WebGL 2 的浏览器打开。文件内嵌 GLB 和 Three.js，无需登录、联网或启动游戏。拖动旋转，滚轮或双指缩放。可选原始姿态、待机、跑动和斩击，支持暂停、慢放和拖动时间轴。

[原头像](Portrait.png) · [原创三视图](Design.png) · [Blender 主文件](Starblade.blend) · [GLB](Starblade.glb) · [面部近景](review/face.png) · [进度记录](../../docs/星刃使样模进度.md)

![离线预览](review/ui.png)

| 正面 | 侧面 | 背面 |
|---|---|---|
| ![](review/v0.png) | ![](review/v2.png) | ![](review/v4.png) |

## 从源码重建

在本目录运行。模型脚本使用 Blender 4.5.17 LTS 和 build/calibration.blend，图像测量使用 Python 3、Pillow、NumPy、SciPy。开发用预览工具依赖 Node.js 22、Chrome 或 Edge。仓库根目录安装开发依赖后，在本目录独立安装 Three.js，避免引入游戏运行时依赖。

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P build/01_form.py -- block
python build/05_measure.py block
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P build/01_form.py -- form
python build/05_measure.py form
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P build/01_form.py -- rig
npm install --no-save --no-package-lock --prefix . three@0.180.0
node build/preview.cjs
node build/test.cjs
```

重建会覆盖同名输出，手工修改前先另存一份。01_form.py 调用细节、发布和动作脚本，材质为网格顶点色。预览页有独立着色，和 Blender 工作台色调不同。预览依赖许可见 [Three-LICENSE.txt](Three-LICENSE.txt)。
