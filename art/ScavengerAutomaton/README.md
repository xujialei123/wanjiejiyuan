# 万界纪元 · 拾荒傀样模

**独立怪物样模，待用户验收。** 对应首个副本“星门试炼”的近战怪物 `shell`。没有接入游戏，也没有改动游戏代码或配置。本轮加长头鼻和獠牙，按设计图重配铁甲、黄铜、眼睛、晶核和晶石的颜色。移动第 6 帧摆动腿抬得更高。倒地检查通过。

## 审阅入口

下载 [Preview.html](Preview.html) 用支持 WebGL 2 的浏览器离线打开。拖动旋转，滚轮或双指缩放，可切换动作、暂停、慢放和拖动时间轴。

[设计图](Design.jpg) · [Blender 主文件](ScavengerAutomaton.blend) · [GLB](ScavengerAutomaton.glb) · [LOD1](ScavengerAutomaton_LOD1.glb) · [动作视频](review/ScavengerAutomaton_motion.mp4) · [检查结果](review/check.json) · [进度记录](../../docs/拾荒傀样模进度.md)

![总览](review/overview.jpg)

![设计图对照](review/design-compare.jpg)

## 设计来源

参考游戏内 `scrap` 四足机械兽：头部取 `crests.png` 第 9 格的机械野猪头（獠牙、颊侧齿轮、橙眼），身体取 `wildlife.js` 的分节甲片、背刺、肩部飞轮和上翘的节状尾。尾部上方的碎石与青绿晶石取意于 `enemies.png` 中的石傀。设计图由图像生成工具制作，仅作造型参考；图中尾巴偏向一侧，模型改为居中。

## 规格

- 单位为米，原点在地面中心，Blender 中朝向 -Y（glTF 中朝向 +Z）。最高点 1.571 米。
- 28 根骨骼（含 4 个挂点），8 个网格，顶点色材质。
- 三角形：LOD0 14,290；LOD1 6,421（约 45%）。
- 回导检查通过。Move 小腿与躯干最大相交 55 对，Death 头与前腿最大相交 17 对，都在检查上限内。Attack 头与前腿、Death 小腿与躯干的最大相交仍是 0。
- 挂点：`SOCKET_ground`（Root）、`SOCKET_head`（头顶）、`SOCKET_chest`（胸前）、`SOCKET_attack`（鼻端前方）。

| 动作 | 帧数（30 fps） | 说明 |
|---|---|---|
| Idle | 60 | 循环，呼吸与飞轮转动 |
| Move | 24 | 原地循环，对角步态。支撑期步幅 0.30 米，对应移速约 0.68 米/秒 |
| Attack | 48 | 0–16 蓄力下蹲并抬起前身，16–24 下砸，**第 24 帧（0.8 秒）命中**，24–48 收招 |
| Hit | 18 | 后仰再复位 |
| Death | 54 | 受创、屈腿、侧倒，停在末帧 |

帧号从 0 起算。Blender 时间轴上命中标记在第 25 帧，骨架自定义属性 `contact_Attack` 同为 25。

## 从源码重建

依赖与星刃使样模相同：Blender 4.5.17 LTS、Pillow、Node.js 22、ffmpeg、Chrome，以及仓库根目录的 esbuild 和 playwright-core。

```sh
npm install --no-save --no-package-lock --prefix . three@0.180.0
CHROME=/usr/local/bin/google-chrome sh build/make.sh
```

`build/01_build.py` 生成形体，`02_rig.py` 负责骨架、动作和导出，`03_check.py` 做空场景回导检查。共用工具在 [../common](../common/)。许可见 [Three-LICENSE.txt](Three-LICENSE.txt)。
