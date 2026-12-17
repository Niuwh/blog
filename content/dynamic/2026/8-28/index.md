+++
date = '2026-08-28T11:39:38+08:00'
draft = false
title = '将博客部署到了cloudflare了，再也不用每次手动上传到自己的服务器了'
keywords = ["牛伟豪","动态"]
type = "dynamic"
topics = ["博客搭建", "学习"]
description = "把 Hugo 博客接入 Cloudflare Pages，推送到 GitHub 后自动构建和部署。"
+++

刚刚成功通过[cloudflare](https://developers.cloudflare.com/pages/framework-guides/deploy-a-hugo-site/)连接到了[github仓库](https://github.com/Niuwh/blog),每次commit之后会自动化将hugo打包后的/public静态资源部署到cloudflare上面，这个动态我将会测试一下，可以正常看到的话，评论区会有yes successed的留言。

参考链接：[https://blog.arguo.org/tech/hugo-cloudflare/#%E5%9F%9F%E5%90%8D%E8%BF%81%E7%A7%BB%E5%88%B0-cloudflare](https://blog.arguo.org/tech/hugo-cloudflare/#%E5%9F%9F%E5%90%8D%E8%BF%81%E7%A7%BB%E5%88%B0-cloudflare)