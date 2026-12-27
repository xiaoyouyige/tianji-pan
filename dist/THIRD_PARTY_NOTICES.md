# 第三方来源与许可

## 经传原文

- 来源：[Brhiza/mingyu](https://github.com/Brhiza/mingyu)，`src/data/zhouyi/texts.json`（固定提交 `3b170e9b5c70bbb4727215c5718d69c523c75432`），其底本为维基文库《周易》各卦页面的固定修订。
- 原作者 / 整理者：Brhiza/mingyu 项目贡献者及维基文库贡献者。
- 许可：[Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/)。古典原文本身属于公有领域；此处沿用其点校转录的许可与署名。
- 本项目对转录做了：统一简体、添加段末句号、整理为结构化字段（卦辞、彖传、大象、六爻爻辞与小象、用辞），以及链接卦画、卦名等。`data/hexagrams.json` 的经传文字部分按 CC BY-SA 4.0 提供；修改后的数据文件须沿用同一许可并保留本署名。

## 卦象校验

- 来源：[qingshano/yijing-data](https://github.com/qingshano/yijing-data)，MIT License。
- 用途：对六十四卦卦画、卦名、互卦、错卦、综卦关系进行交叉校验。未将该仓库的文本直接打包；感谢其结构化整理。

## 历法数据

- 来源：[6tail/lunar-javascript](https://github.com/6tail/lunar-javascript)，MIT License。
- 用途：仅构建时用于预生成 1900–2100 年十二「节」的交接时刻（`data/jie-times.json`）。运行时不包含该库代码。节气交接时间为算法结果，可能与紫金山天文台正式发布历书存在秒级差异。

## 字体与图形

- 应用不内置 Web 字体，使用各设备系统自带的中文宋体、楷体与黑体；字体本身不随本项目分发。
- 卦象应用图标、纸纹与界面图形为本项目原创。
- 首页的星云「天机盘」与演卦时的宇宙罗盘背景，以项目发起人提供的参考图 `source-art/reference-luopan.jpg` 为基础加工而来：裁取了罗盘圆盘，并从中分离、重组合成星云与星空。该参考图及其派生图形供本项目界面使用，不包含在本项目 MIT 许可的原创授权范围内；如需单独再分发这些图像，请先确认原图授权。

## 项目原创内容与免责声明

- 项目原创代码、今译提要、三才四象读法、五行与世应说明、「三才自解」规则文字以 MIT License 发布（见 `LICENSE`）。
- 本应用属传统文化体验与自我觉察工具，不构成医疗、投资、法律、心理、职业或其他专业建议；不声称预测未来或保证任何结果。
