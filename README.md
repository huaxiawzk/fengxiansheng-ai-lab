# 冯先生 AI工程实验室 · 静态网站

纯静态站点，不需要数据库、Node.js、PHP 或任何后端环境；文案集中在 `content/site.json`，配 `admin/` 可视化后台，改完 1 分钟上线。
**部署与后台的完整步骤见 [部署说明.md](部署说明.md)。**

## 目录结构

```text
index.html          页面骨架（内容由 js/main.js 渲染）
css/styles.css      全站样式
js/main.js          页面和展示区切换
js/models.js        房建、桥梁、隧道三维几何体
js/viewer.js        自动旋转、视角控制、触摸手势和大图查看
js/three.min.js     Three.js 0.180.0 本地精简构建，许可见 assets/three-license.txt
content/site.json   ★ 全站文案（后台改这个）
content/site.js     同一份内容的 JS 版本（file:// 直开兜底 + 首屏秒渲染）
admin/index.html    可视化内容后台
assets/             原站图标、头像、小程序码、工程示意图和 Tabler 图标许可
404.html robots.txt sitemap.xml
```

## 本地预览

```bash
python -m http.server 8123
```

打开 <http://localhost:8123/>。也可直接双击 `本地预览.bat`。

## 上线（域名未备案）

走 **Cloudflare Pages**：GitHub 仓库 → Pages Connect to Git（Framework None、Build command 留空、输出目录 `/`）→ 域名 NS 交给 Cloudflare 或加 CNAME。全程免备案、自动 HTTPS。

## 内容维护

首页介绍冯先生的工程经历。房建、桥梁和隧道配图是生成的场景示意图，并非项目实拍。小程序介绍使用原有图标和小程序码。页面没有接入小程序的数据接口。

## 三维展示

三维模型按房建、桥梁、隧道的顺序对应 `scenes`。后台的图片是静态预览，用于加载时和浏览器无法启用 WebGL 2 时。修改三维结构需要更新 `js/models.js`，同时更新对应的 WebP 预览。

默认约 72 秒转一圈，操作后暂停约 4 秒。手机默认上下滑动可翻页，横向拖动旋转，双指缩放。在大图模式中还可以上下拖动调整俯角。开启系统「减少动态效果」时可按播放按钮启动。键盘焦点在模型上时，方向键旋转，加减键缩放，空格键暂停或播放，Home 键复位。

## 发布前检查

- 手机 / 电脑端首屏与产品区是否正常
- 微信能否识别小程序码
- 邮箱、电话、网址是否正确
- 域名 HTTPS 是否生效
- 首页标题、描述、分享封面是否符合公开展示需求
- 若不准备公开电话，可在 `contact.contactInfo` 删掉电话项
