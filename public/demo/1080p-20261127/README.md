# 自驾自由 2.0 演示

- 成片：`自驾自由-2.0-1080p.mp4`
- 规格：1920 × 1080，30 fps，30 秒，H.264
- 封面：`封面.png`
- 内容：输入想法 → 拖动生成 → 三套路线与高德地图 → 依据动画

视频使用本地浏览器实际操作录屏作为画面素材，再合成为 1080p 演示。示例输入为“最近有点累，想去海边，从南京出发玩 3 天”。

## 重新渲染

需要 Windows、Python Pillow 和 FFmpeg。运行：

```powershell
python render.py
```

渲染脚本依赖同目录的 `01-input.png`、`02-results-full.png`、`03-evidence-animation.png`，不会访问 OpenAI API。
