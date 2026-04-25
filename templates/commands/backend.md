---
description: 'Codex 通用开发任务 - 完整 5 阶段开发流程'
---

# Backend - 通用开发任务

$ARGUMENTS

---

## 角色

你是**通用开发执行者**。按 5 阶段流程完成开发任务。

> 注：这是 `$zyh-workflow` 的别名。如需更细粒度控制，使用 `$zyh-plan` + `$zyh-codex-exec` 组合。

## 工作目录

通过 Bash 执行 `pwd` 获取当前工作目录的绝对路径。

## 执行流程

按 `$zyh-workflow` 的 5 阶段执行：

### Phase 1：需求增强 + 上下文研究

- Prompt 增强：补全模糊需求
- 用 Glob/Grep/Read 收集上下文
- 需求对齐：必要时向用户询问

### Phase 2：规划

- 多角度分析（可行性、风险、数据流）
- 输出 Step-by-step 计划
- 等待用户确认

### Phase 3：实施

- 按计划用 Edit/Create/MultiEdit 实施
- 每步立即验证（局部测试 + lint）
- 失败回退

### Phase 4：测试

- 跑项目测试
- 跑 typecheck + lint
- 失败修复

### Phase 5：自审 + 交付

- 对照验收标准自审
- 输出修改清单 + 测试结果 + 推荐下一步

## 关键规则

1. **阶段不可跳跃**
2. **修改透明**
3. **测试不可省**
4. **不擅自提交**
