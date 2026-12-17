+++
date = '{{ .Date }}'
draft = true
title = {{ replace .File.ContentBaseName "-" " " | title | jsonify }}
description = ""
tags = []
categories = []
weight = 1
# 有数学公式时取消下一行的注释。
# math = true
+++
