# 这是我的博客hugo框架

示范站点：[blog.niuwh.cn](https://blog.niuwh.cn)

## 项目构造
使用了theme主题，并且做了界面扩展

## 首页封面和个人头像

替换 `assets/images/home/cover.jpg` 就能更换首页封面。Hugo 会保留原图比例，生成适合不同屏幕的 WebP 图片。封面路径和图片说明在 `content/_index.md` 的 `[hero]` 中设置。

关于页默认只显示文字。放入 `assets/images/about/avatar.webp` 后，姓名上方会显示圆形头像。个人简介、联系方式和作品在 `content/about/index.md` 中编辑。

## 发布动态

在 Decap CMS 中选择「动态」，或在 `content/dynamic/` 下编辑 Markdown。图片和 `index.md` 放在同一目录，正文中用 `![图片说明](photo.jpg)` 引用。同一组图片可以连续写在一起，详情页会保留各组之间的文字。

以下字段都可以省略。使用 Markdown 时，将它们放到文件顶部已有的 `+++` 之间。

```toml
topics = ["生活", "摄影"]
mood = "放松"
location = "公园"
weather = "晴"
pinned = false
```

动态标签会出现在时间线筛选和站内搜索中。将 `pinned` 设为 `true` 后，动态会在时间线、首页和侧栏优先展示。多条置顶动态按发布时间从新到旧排列，筛选时以各自的原始日期为准。

## 项目部署
使用claudflare自动化部署

