# Contributing to Skill Manager

Thanks for helping improve Skill Manager. The project is a local-first, dependency-free Node.js tool for discovering and managing Codex Skills.

## Local setup

```bash
git clone https://github.com/lonelyasacloud/Skill-Manager.git
cd Skill-Manager
npm test
npm run check:web
npm run web
```

Open `http://localhost:4317` while `npm run web` is running. The dashboard reads local Skill metadata; do not include private Skill content, access tokens, or personal paths in screenshots or issue reports.

## Before opening a pull request

- Keep changes focused and avoid unrelated formatting changes.
- Run `npm test` and `npm run check:web`.
- For CLI or discovery changes, also run `node packages/cli/src/index.js doctor`.
- Update the bilingual README when a user-facing workflow changes.
- Add or update tests when behavior changes.

## Reporting issues

Use the GitHub issue forms for bugs, Skill compatibility reports, and feature requests. A compatibility report should include the repository URL and a redacted directory layout or command output; never publish private `SKILL.md` content without permission.

## Security

Do not report security-sensitive issues in a public issue. Use GitHub's private security-advisory flow if available, or contact the repository owner privately. The dashboard's **Needs confirmation / 需确认** signal is a static review cue, not a security certification.

---

# 参与贡献（简体中文）

欢迎帮助改进 Skill Manager。它是一个本地优先、无第三方依赖的 Node.js 工具，用于发现和管理 Codex Skill。

## 本地启动

```bash
git clone https://github.com/lonelyasacloud/Skill-Manager.git
cd Skill-Manager
npm test
npm run check:web
npm run web
```

保持 `npm run web` 运行后，打开 `http://localhost:4317`。页面读取本地 Skill 元数据；提交截图或 Issue 时，请不要包含私有 Skill 内容、访问令牌或个人路径。

## 提交 Pull Request 前

- 保持改动聚焦，避免无关的格式调整。
- 运行 `npm test` 和 `npm run check:web`。
- 如修改 CLI 或扫描逻辑，再运行 `node packages/cli/src/index.js doctor`。
- 用户可见流程变化时同步更新双语 README。
- 行为变化时补充或更新测试。

## 反馈问题

请使用 GitHub Issue 表单提交 Bug、Skill 兼容性和功能建议。兼容性报告应包含仓库地址及脱敏后的目录结构或命令输出；未经授权，请勿公开私有 `SKILL.md` 内容。

## 安全问题

请勿在公开 Issue 中报告敏感安全问题。优先使用 GitHub 私密安全通报功能，或私下联系仓库维护者。面板中的 **需确认** 仅为静态审查提示，不代表安全认证。
