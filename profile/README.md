<div align="center">
  <img src="https://raw.githubusercontent.com/OpenFlux-Hub/.github/main/profile/readme-banner.png" alt="OpenFlux Hub — 开源跨品牌模块化外设驱动底座" width="100%" />
</div>

这里是 **[OpenFlux Hub](https://openflux.work/)** 的开源代码组织，由 [乐禾泽（Kutaze）](https://github.com/onekuta) 发起并与社区贡献者共同维护。

OpenFlux Hub 是一个面向 Windows 10 / 11 的**开源、纯离线优先、0 内置冗余驱动**的跨品牌模块化外设驱动与桌面 RGB 协同中枢。主程序仅保留轻量空壳底座与单一轻量化 Rust 原生守护进程（`openflux-daemon.exe`），全部品牌设备协议与进阶功能均以纯 JS 沙盒 `.afext` 扩展包形式按需安装、升级、启停与卸载。

## 核心底座与基础设施

| 项目或服务 | 职责 |
| :--- | :--- |
| [openflux-hub](https://github.com/OpenFlux-Hub/openflux-hub) | 跨品牌外设驱动桌面端底座（Electron + React + Rust 原生守护进程）、开发者文档与正式安装包分发仓 |
| [extension-registry](https://github.com/OpenFlux-Hub/extension-registry) | 官方扩展市场总索引 `registry.json` 与经 Ed25519 官方签名的 `.afext` 扩展包发布仓 |
| [openflux.work](https://openflux.work/) | 官方网站、浏览器本地交互式演示、[在线开发者文档](https://openflux.work/zh-hans/docs/) 与 WebHID 设备指纹探针 |
| `api.openflux.work` | 部署于 Cloudflare Workers 的无服务器边缘接口，负责爱发电赞助名录缓存与匿名硬件探测回传暂存 |

## 设备协议扩展包

| 项目 | 职责 |
| :--- | :--- |
| [ext-sparklink-keyboard](https://github.com/OpenFlux-Hub/ext-sparklink-keyboard) | 星闪方案高回报率磁轴键盘驱动，覆盖 638+ 款已登记型号，支持 AP / RT / DKS / SOCD 与实时 RGB 帧流 |
| [ext-mchose-keyboard](https://github.com/OpenFlux-Hub/ext-mchose-keyboard) | 迈从系列键盘驱动，支持 GT 75、Ace 60/68/75 等 GLW / QHW 协议机型与 3 槽板载配置管理 |
| [ext-mchose-mouse](https://github.com/OpenFlux-Hub/ext-mchose-mouse) | 迈从无线电竞鼠标与 MagDock 磁吸充电底座协同驱动，支持 DPI / LOD / 8KHz 回报率与真实电量状态 |
| [ext-via-keyboard](https://github.com/OpenFlux-Hub/ext-via-keyboard) | QMK / VIA v3 / Vial 开源固件客制化键盘驱动，支持 32 字节 Raw HID 与 Vial LZMA 定义自动解析 |
| [ext-zmk-keyboard](https://github.com/OpenFlux-Hub/ext-zmk-keyboard) | ZMK Studio 无线双模客制化键盘驱动，支持 WebSerial 与 BLE GATT 免插线键位编排 |

## 跨品牌功能扩展包

| 项目 | 职责 |
| :--- | :--- |
| [feat-rgb-sync](https://github.com/OpenFlux-Hub/feat-rgb-sync) | 多图层无限画布神光与声光同步工作台，支持画布/单图层轮播、WASAPI 按软件内录、OpenRGB 桥接与 AI MCP 控灯 |
| [feat-gif-lighting](https://github.com/OpenFlux-Hub/feat-gif-lighting) | 本地 GIF 动图实时采样逐键灯效推流扩展，通过 `cap:rgb.live-frame@1` 独占租约低延迟输出 |
| [feat-auto-switch](https://github.com/OpenFlux-Hub/feat-auto-switch) | 跟随前台应用与游戏进程自动切换外设板载配置槽位（基于 `cap:profile.slot@1` 能力契约） |

## 分发与安全架构

正式安装包与官方签名扩展包在 GitHub 与腾讯云 CNB 双线同步分发，兼顾全球访问与中国大陆免登录高速下载：

```text
OpenFlux-Hub (GitHub)          腾讯云 CNB (cnb.cool/OpenFlux-Hub)
全球官方主仓 / 源码 / Release  --->  中国大陆免登录高速镜像 / OTA 滚动通道
              |                                    |
              +-----------------+------------------+
                                v
             OpenFlux Hub 桌面底座 (Windows 10/11 x64)
       SHA-256 + Ed25519 双验签  |  6 项 verify-ext 静态安全门禁
```

项目严格遵守以下安全边界：

- **零反作弊风险**：严格禁止内存读写、DLL 注入、内核驱动与 DMA；游戏联动仅使用官方公开遥测接口或常规屏幕/音频采集。
- **纯 JS 沙盒扩展**：所有第三方扩展均须通过静态安全扫描与 6 项 `verify-ext` 门禁，禁止携带 `.exe` / `.dll` / `.node` 原生二进制，禁止调用固件刷写或出厂霍尔校准擦除指令。
- **纯离线优先**：无需注册账号或强制联网即可完整使用核心调校能力。

## 交流与参与

- **官方网站**：[https://openflux.work](https://openflux.work/)
- **开发者文档**：[https://openflux.work/zh-hans/docs/](https://openflux.work/zh-hans/docs/)
- **国内高速下载**：[https://cnb.cool/OpenFlux-Hub/openflux-hub/-/releases](https://cnb.cool/OpenFlux-Hub/openflux-hub/-/releases)
- **问题反馈与新设备适配**：[GitHub Issues](https://github.com/OpenFlux-Hub/openflux-hub/issues)
- **社区讨论**：[GitHub Discussions](https://github.com/OpenFlux-Hub/openflux-hub/discussions)
- **QQ 交流群**：`1131310645`
- **官方联系邮箱**：[`contact@openflux.work`](mailto:contact@openflux.work)
- **赞助与支持**：[爱发电 (afdian.com/a/Kutaze)](https://afdian.com/a/Kutaze)

欢迎提交 Issue 或 Pull Request 参与新设备协议适配、功能扩展开发与文档完善。

## 代码贡献者 (Contributors)

感谢每一位向 **OpenFlux-Hub** 全组织仓库贡献代码的开发者。

<!-- ORG-CONTRIBUTORS:START -->
<div align="center">
  <a href="https://github.com/estrellakuta" title="@estrellakuta · 114 次提交 · 11 个仓库" target="_blank" rel="noopener noreferrer"><img src="https://raw.githubusercontent.com/OpenFlux-Hub/.github/main/profile/avatars/estrellakuta.svg" width="56" height="56" alt="@estrellakuta" /></a>&nbsp;<a href="https://github.com/onekuta" title="@onekuta · 64 次提交 · 3 个仓库" target="_blank" rel="noopener noreferrer"><img src="https://raw.githubusercontent.com/OpenFlux-Hub/.github/main/profile/avatars/onekuta.svg" width="56" height="56" alt="@onekuta" /></a>
</div>
<!-- ORG-CONTRIBUTORS:END -->

## 许可证

本组织下开源项目默认采用 **MIT License**，具体授权条款以各仓库根目录的 `LICENSE` 文件为准。
