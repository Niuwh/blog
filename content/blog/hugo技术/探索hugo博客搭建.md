+++
date = '2026-08-24T15:18:15+08:00'
lastmod = '2026-12-13'
draft = false
title = '探索hugo博客搭建'
description = "介绍牛伟豪的博客如何组织 Hugo 项目、预览和发布内容，以及维护主题样式与 Cloudflare Pages 部署。"
keywords = ["Hugo", "教程"]
linktitle = "探索hugo博客搭建"
weight = "1"
tags = ["Hugo", "Stack", "博客搭建"]
categories = ["hugo技术"]
+++

# 博客搭建基本教程

这个博客用 Hugo 读取 Markdown 和模板，生成静态网页。Stack 主题提供文章、分类、搜索等页面，我在项目里定制了首页、导航、动态和友链。本篇记录如何拿到源码、在本机预览，以及日常写文章和维护站点时要改哪些文件。

## 下载项目和本地预览

先安装 Git 和 Hugo Extended。仓库内的 Stack 主题声明的最低版本为 Hugo 0.157.0，本站的 SCSS 构建需要 Extended 版。当前本地验证使用的是 Hugo 0.165.0 Extended。

```sh
git clone https://github.com/Niuwh/blog.git
cd blog
hugo version
hugo server
```

在浏览器打开 [http://localhost:1313/](http://localhost:1313/)。Hugo 会监视源文件，保存后自动刷新预览。终端按 `Ctrl+C` 结束服务。Windows 如果把 `hugo.exe` 放在项目根目录，可以在 PowerShell 中用 `.\hugo.exe version` 和 `.\hugo.exe server`。主题已经随仓库检出。

## 项目目录

| 路径 | 用途 |
| --- | --- |
| `hugo.toml` | 管理站点地址、菜单、分页、文章目录和 Giscus 评论配置。 |
| `content/_index.md` | 管理首页介绍、置顶文章、主图和外部链接。 |
| `content/blog/` | 存放长文，平时按技术主题分目录。文章的分类和标签由 front matter 中的 `categories` 和 `tags` 指定。 |
| `content/dynamic/` | 按年份存放短动态。带图片的动态可以用单独的目录，把 `index.md` 和图片放在一起。 |
| `content/about/`、`content/friends/`、`content/page/` | 存放关于、友链、搜索和归档页面。友链条目维护在 `data/friends.yaml`。 |
| `archetypes/` | 新建内容的模板。文章用 `blog.md`，动态用 `dynamic.md`。 |
| `layouts/`、`i18n/zh.toml` | 定制首页、动态、友链和导航模板，维护页面中的中文界面文字。 |
| `assets/`、`themes/stack/` | 前者存放项目样式和图标，后者是随仓库维护的 Stack 基础主题。 |
| `static/`、`functions/api/` | `static/` 原样复制到站点，含图标和 Decap CMS 后台；`functions/api/` 包含 Cloudflare Pages 上的 GitHub OAuth 接口。 |
| `public/`、`resources/` | 分别存放生成的站点文件和处理后的资源缓存。Git 已忽略这两个目录。 |

文章目录下的 `_index.md` 描述栏目页面。单篇文章可以直接写成 `标题.md`。用 `目录/index.md` 的方式组织内容时，Hugo 会把目录内的图片识别为该页的资源。

## 新建文章和动态

以下命令在项目根目录分别执行，路径可以按内容调整。

```sh
hugo new content "blog/前端技术/hugo-使用笔记.md"
hugo new content "dynamic/2026/2026-12-13-散步/index.md"
hugo server -D
```

生成文件后，先改开头 `+++` 之间的 TOML front matter。常用字段有 `title`（标题）、`date`（发布日期）、`description`（摘要）、`tags`（标签）和 `categories`（分类）。有数学公式的文章可以单独设置 `math = true` 来加载 KaTeX。页面的更新时间优先读取 Git 历史，再回退到 `lastmod` 和 `date`。

用 Hugo 新建的文章和动态默认为草稿。写作时用 `hugo server -D` 预览，发布前把 `draft` 改为 `false`。动态页头的 `type = "dynamic"` 让后台能区分动态和栏目页。如果动态目录里有 `walk.jpg`，正文里可以用 `![散步时拍下的照片](walk.jpg)` 引用它。

线上还可以通过 [`/admin/`](https://blog.niuwh.cn/admin/) 处理动态。Decap CMS 需要有仓库写权限的 GitHub 账号。新动态会放在 `content/dynamic/年份/日期-标题/index.md`，图片与正文同目录。Decap 的日期标签按 UTC 计算，跨年时目录年份和北京时间可能相差一年。含 OAuth 的登录流程在 Cloudflare Pages 环境运行，本地 `hugo server` 负责静态页面预览。

## 修改首页和配色

首页文字、置顶文章路径和主图位置在 `content/_index.md`，页面结构在 `layouts/home.html`。调整置顶内容时，把 `journal.featured` 指向对应的内容路径；主图由 `journal.photo.page` 和 `journal.photo.file` 一起定位。

Stack 会从 `assets/scss/custom.scss` 导入项目自定义样式。全站配色、明暗变量和顶部导航在 `journal-shell.scss`，首页主视觉在 `journal-home.scss`，文章和动态阅读样式在 `journal-reading.scss`。改完后可以用导航右侧的按钮切换明暗模式，检查首页和正文的显示效果。

## 正式构建和部署

```sh
hugo --minify --baseURL https://blog.niuwh.cn/
```

Hugo 会把公开页面输出到 `public/`。本地预览使用 `hugo.toml` 中的地址，生产构建自动读取 `config/production/hugo.toml` 中的正式域名。上面的命令也显式指定了这个域名，确保规范链接和 RSS 指向正式站点。

项目通过 Cloudflare Pages 从 GitHub 仓库自动部署。重新配置部署时，可将仓库根目录作为构建目录，将 `public` 作为输出目录，使用上面的构建命令，并通过 `HUGO_VERSION` 选择兼容版本。日常更新时，先在本地构建确认结果，再将 Markdown、模板或样式等源文件提交并推送到部署分支。

## 参考

- [本站 GitHub 源码](https://github.com/Niuwh/blog)
- [Hugo 官方快速入门](https://gohugo.io/getting-started/quick-start/)
- [Hugo 静态网站构建实战手册](https://jimmysong.io/zh/book/hugo-handbook/)
- [Stack 主题官方文档](https://stack.cai.im/zh/guide/getting-started)
- [Cloudflare Pages 的 Hugo 部署文档](https://developers.cloudflare.com/pages/framework-guides/deploy-a-hugo-site/)
