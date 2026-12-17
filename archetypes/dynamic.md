+++
date = '{{ .Date }}'
draft = true
title = {{ replace .File.ContentBaseName "-" " " | title | jsonify }}
type = "dynamic"
description = ""
topics = []  # 可选，如 ["生活", "学习"]
mood = ""
location = ""
weather = ""
pinned = false
+++
