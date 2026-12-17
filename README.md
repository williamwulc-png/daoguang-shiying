# 刀光诗影

在 344,332 首诗、词、曲里数十三种兵器，看诗人笔下的兵器和战阵里的兵器差多远。
“数字人文导论”课程期末项目。

## 怎么看

- 本地：下载仓库后双击 `index.html`，不需要安装任何东西，也不需要联网。
- 线上：仓库 Settings → Pages → Deploy from a branch → `main` / `/ (root)`，保存后访问 `https://<用户名>.github.io/daoguang-shiying/`。

## 页面

| 路径 | 内容 |
| --- | --- |
| `#/` | 长卷：五章叙事（《诗经》无剑、诗中的剑与阵中的弩、谁在写剑、宋人收剑、元曲里的刀枪）和可保存的拓片卡 |
| `#/pu/<兵器>` | 兵器谱：每种兵器怎么数、各语料占比、随机诗句 |
| `#/ren/<诗人>` | 诗人：存世三十篇以上的 1,161 位作者各写了哪些兵器 |
| `#/ling` | 兵器飞花令：只接受语料里真实存在的句子 |
| `#/fa` | 方法：数据来源、统计口径、十三张词表、已知问题 |

## 数据从哪里来

- 诗词文本：[chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT 许可）。用到《诗经》305 篇、《楚辞》65 篇、唐诗 57,607 首、宋诗 254,248 首、宋词 21,050 首、元曲 11,057 篇。库里没有汉魏六朝诗和明清诗。
- 制度文献：《通典》卷一百四十八《兵一·立军》所引李靖兵法、《唐六典》卷十六“武库令”，据“殆知阁古代文献”电子本摘录。电子本未经校勘，引用请核对点校本。
- 页面上所有数字都由 `pipeline/build.py` 从上述文本算出，没有手填的数字。

## 重新计算

```bash
pip install opencc-python-reimplemented
git clone --depth 1 https://github.com/chinese-poetry/chinese-poetry.git /path/to/chinese-poetry
cd pipeline
python3 build.py --src /path/to/chinese-poetry --out ../data   # 约半分钟
python3 fonts.py                                               # 只在标题用字变了时才需要
```

`build.py` 做三件事：繁体转简体并归并异体字（劒、劔→剑，鎗→枪，楯→盾等）；按每种兵器的用字表、整词表和排除词表逐句匹配；按篇统计占比。词表全文在 `build.py` 开头，也显示在网站的方法页。

`pipeline/samples/` 是每种兵器随机抽出的 100 句，留给人工判断“这一句是不是真的在写兵器”。**这一步还没有做**，所以网站目前没有给出准确率。

## 已知问题

- 词表匹配分不清比喻和实指，也会有漏掉的排除词。
- 《诗经》《楚辞》篇数很少，网站只报篇数，不拿它们的比例和唐宋比较。
- 作者归属和篇目划分沿用 chinese-poetry 的整理结果，没有另行校对。
- 兵器线描是示意图，不是文物实测。

## 第三方内容

- 标题字体：[Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 的子集，SIL Open Font License 1.1，许可全文在 `assets/fonts/OFL.txt`。
- 正文字体使用访问者系统自带的宋体，不随仓库分发。
