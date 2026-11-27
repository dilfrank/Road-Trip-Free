# 自驾自由 2.0 操作演示

视频规格：1920 × 1080、30 fps、30 秒、H.264，无音轨。画面取自浏览器交互后的实际界面，只保留操作演示，无旁白和解说字幕。

## 重新渲染

需要 Windows、Python Pillow 和 FFmpeg。运行：

```powershell
python render.py
```

渲染脚本使用同目录的浏览器截图，不调用 OpenAI API。
