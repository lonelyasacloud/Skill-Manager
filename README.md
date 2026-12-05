# Skill Manager

> English | [简体中文](#简体中文)

Local-first dashboard and CLI for discovering, organizing, reviewing, and managing Codex Skills.

Skill Manager helps you distinguish project, user-installed, Codex system, and plugin Skills; install compatible Skills from GitHub; and manage the Skills you control without treating runtime-provided system components as ordinary files.

## Dashboard preview

![Skill Manager dashboard](assets/dashboard.png)

## Quick start

```bash
node packages/cli/src/index.js init
node packages/cli/src/index.js list
node packages/cli/src/index.js recommend
node packages/cli/src/index.js doctor
```

Start the local dashboard:

```bash
npm run web
```

Open `http://localhost:4317`. No build step or external runtime dependency is required. Keep this command running while using the dashboard. After pulling an update that changes `packages/web/server.js`, restart `npm run web` so the API and static resources reload together.

## What it does

- Discover Skills across the current project, user installation, Codex system, and plugins.
- Search and filter by category, status, source, and review signal. Use **Clear filters / 清除筛选** to return to the full list.
- Install compatible Skill repositories from GitHub.
- Show project recommendations, concise descriptions, and the original `SKILL.md`.
- Allow project and user Skills to be disabled and restored. Disabling moves only the direct Skill directory into the project-local `.skill-manager/disabled/` isolation area; restoring moves it back.
- Allow deletion only for user-installed or Skill-Manager-installed Skills. System, plugin, and project Skills are protected from deletion here.

### Review signals are not security verdicts

Skills mentioning external network access, recursive deletion, or script execution receive a static-rule **Needs confirmation / 需确认** prompt. This is a review cue, not a safety certification. Read the `SKILL.md`, decide whether the capability fits the current project's permission boundary, then explicitly mark it as confirmed if appropriate. The original signal remains visible for traceability.

## Local state and discovery

Project configuration is stored in `.codex/skills.yaml` when writable; otherwise Skill Manager falls back to `.skill-manager/skills.yaml`. Runtime state, operation logs, and isolated Skills live under `.skill-manager/` and are ignored by Git.

- Override the project config location with `SKILL_MANAGER_CONFIG_DIR`.
- GitHub-installed Skills are stored in `~/.skill-manager/skills`; override this with `SKILL_MANAGER_HOME`.
- The scanner recognizes directories containing `SKILL.md` under `.agents/skills`, project `.codex/skills`, `~/.codex/skills`, and `~/.codex/plugins/cache`.
- Skill Manager uses Node built-ins only and never executes scripts found inside a Skill while scanning it.

---

## 简体中文

以本地优先方式运行的 Codex Skill 管理面板与命令行工具，用于发现、整理、确认和管理 Skill。

Skill Manager 能区分项目内、用户安装、Codex 系统内置与插件提供的 Skill；支持从 GitHub 安装兼容仓库；并且只管理用户实际可控的 Skill，不会把运行时系统组件误当作普通文件处理。

## 快速开始

```bash
node packages/cli/src/index.js init
node packages/cli/src/index.js list
node packages/cli/src/index.js recommend
node packages/cli/src/index.js doctor
```

启动本地面板：

```bash
npm run web
```

然后打开 `http://localhost:4317`。无需构建步骤或外部运行时依赖；使用页面期间请保持该命令运行。若拉取的更新修改了 `packages/web/server.js`，请重启 `npm run web`，使 API 与静态资源同时更新。

## 核心能力

- 扫描当前项目、用户安装、Codex 系统内置和插件中的 Skill。
- 按分类、状态、来源和确认提示搜索/筛选；使用 **清除筛选** 可回到完整列表。
- 从 GitHub 安装兼容的 Skill 仓库。
- 展示项目推荐、简要说明与原始 `SKILL.md`。
- 支持停用和恢复项目 Skill、用户安装 Skill。停用时仅将该 Skill 的直接目录移入项目级 `.skill-manager/disabled/` 隔离区，恢复时移回原路径。
- 只允许删除用户安装或由 Skill Manager 安装的 Skill；系统、插件和项目 Skill 受到保护，不能在这里删除。

### “需确认”不是安全结论

当 Skill 文本中出现外部网络访问、递归删除或脚本执行等静态规则信号时，页面会显示 **需确认**。它是提示，不是安全认证：请先阅读 `SKILL.md`，判断其能力是否符合当前项目的权限边界；确认无误后可手动标记为已确认。原始提示会保留，以便追溯。

## 本地状态与扫描范围

项目配置优先存入 `.codex/skills.yaml`；不可写时会回退到 `.skill-manager/skills.yaml`。运行状态、操作记录和被隔离的 Skill 存在 `.skill-manager/` 下，并由 Git 忽略。

- 可通过 `SKILL_MANAGER_CONFIG_DIR` 覆盖项目配置位置。
- GitHub 安装的 Skill 默认存入 `~/.skill-manager/skills`，可通过 `SKILL_MANAGER_HOME` 覆盖。
- 扫描器会识别 `.agents/skills`、项目 `.codex/skills`、`~/.codex/skills` 和 `~/.codex/plugins/cache` 内含 `SKILL.md` 的目录。
- Skill Manager 只使用 Node 内置能力，扫描时不会执行 Skill 内附带的脚本。

---

## About LonelyCloud Labs

本项目由 LonelyCloud Labs 发起并维护。

LonelyCloud Labs is an independent software and research lab focused on privacy compliance, regulatory research, and practical software tools.
