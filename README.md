# LAST LOCAL

**Times Square–42nd Street Station — 一个可用浏览器直接游玩的第一人称 Three.js 地铁站漫游。**

夜晚 11:47，雨。你站在时报广场–42 街站的地面入口，手里只有十二美元。买一张单程票，刷过闸机，下到 1·2·3 号站台，搭上今晚开往 34 St–Penn Station 的末班慢车。

整个场景没有外部模型、贴图或音频文件：几何、材质、马赛克、广告、广播、雨声与灯光全部在运行时程序化生成，最终打包成一个可离线运行的 `index.html`。

![LAST LOCAL 标题画面](docs/menu.jpg)

## 截图

| 中央大厅与检票闸机 | 报摊 |
| --- | --- |
| ![大厅](docs/hall.jpg) | ![报摊](docs/kiosk.jpg) |
| **1·2·3 号站台与进站列车** | **R142 车厢内部** |
| ![站台](docs/platform.jpg) | ![车厢](docs/train.jpg) |
| **雨夜街口（42 St & Broadway）** |  |
| ![街口](docs/street.jpg) |  |

## 直接游玩

**方式一：本地打开**

下载本仓库，双击 `index.html`。无需联网、无需本地服务器；Three.js r170、字体、贴图与音效均已内嵌（约 1.4 MB）。

**方式二：GitHub Pages**

仓库已包含 [`.github/workflows/pages.yml`](.github/workflows/pages.yml)。推到 GitHub 后，在 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**，之后每次推送 `main` 分支都会自动发布到 `https://<用户名>.github.io/<仓库名>/`。

**方式三：本地静态服务器**

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

> 需要支持 WebGL 2 的现代浏览器（Chrome / Edge / Firefox / Safari 新版）。建议戴耳机；点击「进入车站」后浏览器才会允许播放声音与请求鼠标锁定。

### 操作

| 动作 | 电脑 | 手机 / 平板（建议横屏） |
| --- | --- | --- |
| 移动 | `W` `A` `S` `D` / 方向键 | 左下角虚拟摇杆 |
| 环视 | 鼠标 | 在画面空白处拖动 |
| 快走 | `Shift` | 右下角「快走」键 |
| 互动（购票、刷卡、买东西、拾取、上下车） | `E` | 右下角「互动」键 |
| 静音 | `M` | 暂停菜单内切换 |
| 暂停 / 画质切换 | `Esc` | 左上角暂停按钮 |

### 流程提示

1. 在地面雨夜入口看一会儿街景，沿阶梯进入站厅。
2. 到大厅**南侧**的蓝色 MetroCard 售票机买一张 `$2.90` 单程票（也可以只买票不买别的）。
3. 在中央检票闸机前按 `E` /「互动」刷卡，三辊闸机会转动并亮起绿灯。
4. 进入付费区，走下楼梯到站台；列车进站、开门后走进去即可。
5. 列车停站约半分钟，关门后驶向 34 St–Penn Station，随后进入结局结算；选择「继续探索」可以在自由模式里慢慢看。
6. 站厅报摊卖热咖啡 `$1.75`、碱水结 `$3.50`、瓶装水 `$2.00`、纽约时报 `$2.50` 等；站内还藏着 3 件失物。

### 画质

默认按设备自动选择，也可在暂停菜单里实时切换，或在 URL 中指定：

| 档位 | 参数 | 内容 |
| --- | --- | --- |
| 性能 | `?q=performance` | 关闭景深、运动模糊与部分动态灯，适合手机与集成显卡 |
| 均衡（默认） | `?q=balanced` | 平面反射、Dynamic Draw 阴影、泛光、体积雾、胶片调色 |
| 电影级 | `?q=cinematic` | 追加景深（DoF）与运动模糊，面向独立显卡 |

其他可用参数：`?autostart=1` 跳过标题直接进入（用于录屏/调试）。

## 项目结构

```text
.
├── index.html                  # 构建产物：单文件、可离线游玩的完整游戏（已提交，便于直接部署 Pages）
├── src/
│   ├── template.html           # 页面结构、HUD/弹窗样式、内联 SVG 图标
│   ├── js/
│   │   ├── 01_core.js          # 渲染器、场景、相机、状态与输入
│   │   ├── 02_textures.js      # 程序化贴图、材质库、招牌/海报/马赛克绘制
│   │   ├── 03_world_a.js       # 大厅、报摊、售票机、闸机、楼梯、地面街口
│   │   ├── 03_world_b.js       # 站台、轨道、隧道、粒子与灯光装配
│   │   ├── 04_train.js         # R142 风格列车（外观、内饰、车门、灯光）
│   │   ├── 05_audio.js         # Web Audio 合成环境声、列车声与英文广播
│   │   ├── 05_post.js          # 后处理链（ACES、泛光、DoF、残影、色调、颗粒）
│   │   ├── 07_game_a.js        # 交互、任务、商店/售票机界面逻辑
│   │   └── 07_game_b.js        # 列车运行、碰撞/可行走区域、循环与调试钩子
│   └── fonts/embedded.css      # 内嵌的 latin 子集 WOFF2 字体（Barlow Condensed / IBM Plex Mono / Playfair Display）
├── docs/                       # README 截图
├── build.py                    # 一键打包脚本：拼合源码 → esbuild 压缩 → 注入字体与模板 → index.html
├── package.json                # 仅构建期依赖：three@0.170.0、esbuild@0.24.0
├── LICENSE                     # MIT
└── THIRD_PARTY_NOTICES.md      # Three.js、字体与声明
```

## 本地开发与构建

构建只需要 Python 3 和 Node.js：

```bash
npm install          # 安装 three@0.170.0 与 esbuild@0.24.0（仅开发依赖，不会进入产物）
npm run build        # 等价于 python3 build.py，重新生成 ./index.html
npm run serve        # 可选：本地静态服务器 http://localhost:8080
```

`build.py` 也可以写成 `python3 build.py --out dist/index.html` 输出到别处。脚本会先依次寻找 `ESBUILD_BIN`、`vendor/esbuild`、`node_modules/.bin/esbuild`，最后回退到 `npx esbuild`；源码顺序由 `src/js/` 下的文件名前缀决定，新增模块时请沿用编号命名。

源码阅读入口是 `src/js/01_core.js`，其中定义了全局命名空间与场景尺度（1 单位 = 1 米，站台层轨面标高 −6.9 m，大厅标高 0）。调试时可在浏览器控制台使用 `window.__LL`（`teleport(x, z, yaw, pitch)`、`setTrain(...)`、`info` 等）。

## 实现要点

- **单文件交付**：Three.js 与全部游戏逻辑被压缩进一段内联 ES Module；字体以 base64 WOFF2 写入 CSS；没有任何运行时网络请求。
- **真实尺度与体积**：站台、轨距（1.435 m）、车辆、楼梯、闸机、报摊与售票机均按米制建模；站台立柱、拱脚、檐口与筒形天花构成连续的视线遮挡，而不是单角度布景。
- **程序化资产**：釉面砖（带缺角、污渍与勾缝）、马赛克站名牌与壁画、水磨石地面、轨道道砟、广告灯箱、报纸与商品包装，全部由 Canvas 2D 与后期污渍算法生成；同一张贴图在不同物体上复用不同 UV 与色调，避免“复制粘贴感”。
- **照明与镜头**：暖色荧光灯管与冷色补光混用、点光源衰减、聚光阴影、体积雾、湿地面反射（`Reflector`）与局部水洼；后处理链包含 ACES 输出、`UnrealBloomPass`、可选的 `BokehPass` 景深与 `AfterimagePass` 运动模糊，以及胶片颗粒、色散与暗角着色器。
- **“刚有人来过”**：关不严的员工门、长椅上的报纸和咖啡杯、地上的易拉罐、湿滑警示牌与水桶、转动的立柱风扇、滴水与涟漪、轨道边的老鼠、街口 NYPD 警戒带与仍在下雨的夜空。
- **可进入的列车**：四节编组 R142 风格不锈钢列车，有波纹下裙板、滑动塞拉门、橙色桶形座椅、立柱与黄色拉环、线路图与广告；到站、开门、关门、起步均由状态机驱动，并配有合成的英文报站与关门提示（中文双语字幕）。
- **声音**：全部由 Web Audio 实时合成——雨声、荧光灯嗡鸣、隧道风、列车轰鸣与刹车尖啸、钢轨接缝、闸机提示音、报摊收银音与语音播报。
- **移动端**：触屏下自动切换为虚拟摇杆 + 拖动环视 + 互动/快走按键，弹窗改为底部抽屉式布局，并在窄横屏下压缩排版。

## 说明与声明

- 场景内的站名牌、导向标识与广告文案均为英文；界面与字幕为中文。
- 纽约地铁事实参考了 1904 年启用的原 IRT 车站、1/2/3/7/N/Q/R/W/S 线与 42 St–Port Authority（A·C·E）的付费区连通，以及 Jacob Lawrence《New York in Transit》（2001）、Roy Lichtenstein《Times Square Mural》（2002）、Nick Cave《Each One, Every One, Equal All》（2022）等公共艺术。**场景中的马赛克壁画、海报与标识是受其启发的原创致敬作品，并非原作复制。**
- 本项目为非官方、非商业的爱好者作品，与 MTA、NYC Transit 或纽约市政府无关联，也未获其背书。
- 代码以 MIT 许可发布；第三方组件与字体许可见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

---

*“The city never sleeps. But the last local waits for no one.”*
