# 痛房工坊 ItaRoom

基于 React + TypeScript + Three.js (`@react-three/fiber`) + Tailwind CSS + Vite 构建的 3D 二次元痛房 DIY 互动工坊。

支持自定义谷子制作（吧唧、立牌、流麻、小卡、海报、钥匙扣、抱枕、3D 手办）、3D 房间自由摆设与沉浸赏玩、床品与痛柜灯箱/电脑壁纸定制、高清壁纸导出，并同时支持 **PC 单文件离线 HTML 版**与**小红书小工具容器包**双构建。

## 环境要求

- Node.js 18+
- npm

## 快速开始

```bash
# 安装依赖
npm install

# 启动本地开发预览
npm run dev
```

## 构建命令

```bash
# 构建 PC 单文件离线 HTML（输出至 dist-web/index.html）
npm run build:web

# 构建小红书小工具包（输出至 dist/ 并打包校验 itaroom-xhs-minitool.zip）
npm run build:xhs

# 同时构建 Web 版与小红书小工具版
npm run build:all

# 仅校验小红书小工具打包产物
npm run verify:xhs
```

## 核心目录结构

```text
src/
├── components/     # UI 界面、侧边谷子工坊、弹窗与 3D 场景组件
├── three/          # Three.js 程序化材质、3D 手办、吧唧、抱枕、流麻等渲染模块
├── hooks/          # 房间状态管理与窗口适配 hooks
├── constants/      # 房间配置、风格/窗景预设、默认痛房数据与内置素材
├── utils/          # 谷子合成器、图像处理、跨端桥接与 WebGL 兼容工具
├── platform/       # Web 端存储、GLB 加载与壁纸导出适配层
└── assets/         # 内置动漫素材资源
scripts/
└── build-xhs-zip.mjs  # 小红书小工具容器规范自检与 zip 打包脚本
```
