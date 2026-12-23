# 好布牛选 · 服务管理 › 服务列表（单文件原型）

在线访问：**https://yuhang-1008611.github.io/haobuniuxuan-prototype/**

> 现货面料交易与智能服务平台「好布牛选」· 个人中心 · 服务商端「服务管理 › 服务列表」高保真可交互原型。
> 单文件、零构建、打开即用；本仓库仅包含演示原型，不含 PRD、业务文档与完整工程代码。

## 这是什么

- **页面**：个人中心 · 服务管理 › 服务列表（第三方服务 3P · 单 SKU）
- **形态**：`index.html` 单文件（React 18 + Tailwind CSS + shadcn/ui Zinc 视觉），全部逻辑与 Mock 数据内联
- **数据**：12 条个人服务商演示种子，覆盖草稿／待审核／已上架／已驳回／已下架／强制下架 6 种状态；仅在当前会话内生效，可在右上角头像菜单「重置演示数据」

## 可体验的交互

| 模块 | 能力 |
| --- | --- |
| 服务列表 | 7 个状态页签（含计数）、关键词／服务类型／更新时间区间筛选、搜索·重置·导出同排、9 列表格、分页、空态 |
| 状态流转 | 按状态动态提供 查看／编辑／提交审核／撤回／下架／删除；二次确认弹窗；强制下架未整改拦截；类目停用提示 |
| 新建 / 编辑抽屉 | 10 字段单 SKU 表单：图标与主图上传（或示例图）、自定义下拉、富文本编辑器、PDF 协议；草稿仅校验名称，提交全量校验并定位首个错误 |
| 服务详情 | 基础与定价、描述与详情、协议在线预览与 PDF 下载、审核与上下架轨迹倒序 |
| 导出与提示 | 真实导出 CSV（按当前筛选全量 10 字段）；Toast 提示；复制服务编码 |

快速走查建议：`新建服务 → 填入示例 → 提交审核 → 确认提交`；或到「强制下架」页签尝试直接提交审核（会被拦截，需先编辑保存整改）。

## 技术说明

- 仅 CDN 引入 React 18 UMD、ReactDOM 18 UMD、`@babel/standalone`、`https://cdn.tailwindcss.com`，代码写在 `<script type="text/babel">` 内（标准 JSX，无 TS 注解）
- `@babel/standalone` 8.x 默认 automatic JSX runtime 会生成 `import` 导致内联脚本报错，页面已显式注册 classic runtime 预设解决
- 图标全部为 inline SVG（Lucide 线性风格）；弹窗通过 `ReactDOM.createPortal` 挂到 body，避免被表格 sticky 单元格层叠上下文影响
- 本地打开：直接双击 `index.html`（需联网加载上述 CDN）

## 目录

```
index.html                          # 单文件原型（全部代码与数据）
README.md                           # 本说明
.github/workflows/deploy-pages.yml  # GitHub Pages 自动部署（推送 main 后发布根目录 index.html）
```
