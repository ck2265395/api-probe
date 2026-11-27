# Git 场景模板与 PEQ 对外接口拨测设计

## 目标

API Probe 不再要求使用者逐步搭建 HTTP 请求。开发者在 Git 中维护声明式 YAML 场景，系统同步后在后台页面展示完整流程。日常使用者只选择平台环境并维护 `baseUrl`、账号密码及稳定业务引用变量，然后运行或调度场景。

首个模板覆盖 `moondrop-service` 的 PEQ 对外 V2 接口，验证真实用户链路，并确保正式环境产生的数据一定进入清理流程。

## 非目标

- 不拨测 `/api/v1/admin/*` 后台管理接口。
- 不从 Swagger 自动猜测完整业务流程；OpenAPI 只作为接口目录和字段参考。
- 首版不执行任意 JavaScript。
- 不创建拨测专用产品及其关联数据，也不按特殊产品 UUID 在业务接口中增加过滤条件。
- 可视化编辑器不再作为场景的主要维护入口；Git 场景默认只读。

## 采用方案

### 方案对比

1. **Git YAML 场景模板（采用）**：声明式、便于审查和回滚，可由系统编译为现有 `ScenarioDefinition`。
2. **Postman Collection**：交换格式成熟，但脚本能力过重，业务清理语义和版本同步不够明确。
3. **TypeScript 场景**：最灵活，但无法安全、稳定地展示为后台页面，也不适合非开发人员理解。

YAML 使用受限能力：Handlebars 变量替换、JSONPath 提取、结构化断言和 always cleanup。复杂转换后续通过受控内置 helper 扩展，而不是执行任意代码。

## 仓库结构

```text
scenarios/
  moondrop-service/
    peq-config-e2e.yaml
  schema/
    scenario.schema.json
```

模板包含稳定的 `key`，用于同步时定位同一场景：

```yaml
schemaVersion: 1
key: moondrop-service.peq-config-e2e
name: PEQ 配置对外接口 E2E
platform: moondrop-service
requiredVariables:
  - email
  - password
  - peqProductUuid
steps: []
cleanup: []
```

## YAML 能力

每个普通步骤支持：

- `request.method/path/query/headers/body/timeoutMs`
- `extract`：从 `body`、`header`、`cookie` 或完整响应提取变量
- `assert`：状态码、JSONPath、响应头及耗时断言
- `enabled`

变量通过 `{{name}}` 引用。运行时上下文由环境普通变量、敏感变量、内置变量和前序步骤提取值组成。提取变量在整个场景内共享。

清理步骤位于 `cleanup`，编译为现有 `kind: CLEANUP`，无论普通步骤成功、断言失败或网络异常都执行。资源 ID 必须来源于本次运行的创建步骤，继续沿用现有生命周期安全校验和中断恢复机制。

## Git 同步

`probe-service` 增加场景同步器：

1. 扫描 `scenarios/**/*.yaml`。
2. 使用 JSON Schema 和现有 `compileScenario` 校验。
3. 将 YAML 编译成当前 `ScenarioDefinition`。
4. 根据模板 `key` 幂等定位场景。
5. 内容摘要未变化时不创建版本；变化时创建新版本并更新 `currentVersion`。
6. 同步只新增版本，不覆盖历史版本，不自动删除数据库场景。

数据库为 `probe_scenario` 增加 `source`、`source_key`、`source_hash`：

- `source = GIT | MANUAL`
- Git 场景页面只读
- `source_key` 唯一定位模板
- `source_hash` 防止重复生成版本

同步入口采用显式命令 `npm run scenarios:sync --workspace probe-service`，部署时在数据库迁移后执行。后台增加“同步 Git 场景”操作可作为后续增强，首版不依赖应用启动时隐式同步，避免多实例竞争和启动失败。

YAML 解析引入单一依赖 `yaml`，不引入脚本运行时。

## 页面体验

场景列表区分来源：`Git` 或 `手工`。Git 场景详情展示：

- 场景说明和所需环境变量
- 按顺序排列的普通步骤
- 每步请求、提取和断言
- 独立的清理步骤区
- 当前 Git 模板 key、摘要和同步版本

Git 场景不显示逐步骤编辑控件。用户可选择目标环境、查看缺失变量提示、立即运行或创建调度。环境页面仍是唯一需要维护 baseURL、账号密码和业务引用变量的地方。

## 首个 PEQ 对外接口场景

环境变量：

- `email`：拨测普通用户账号
- `password`：敏感变量
- `peqProductUuid`：复用一个长期存在的真实产品 UUID

流程：

1. `POST /api/v2/account/login`，提取 `$.data.token`。
2. `POST /api/v2/peq-configs`，创建标题为 `__PROBE__{{runId}}`、类型为 `PRIVATE` 的配置，产品使用 `{{peqProductUuid}}`，提取 `$.data.uuid` 为 `peqConfigUuid`。
3. `GET /api/v2/peq-configs/{{peqConfigUuid}}`，携带 token，验证 UUID、标题、产品 UUID 和 PRIVATE 类型。
4. `GET /api/v2/peq-configs/mine`，验证当前用户可看到本次配置。
5. 点赞并查询详情验证，再取消点赞。
6. 收藏并查询详情验证，再取消收藏。
7. 可执行下载计数接口并验证计数增长（若响应字段与并发条件允许稳定断言）。
8. cleanup 使用同一 token 调用 `DELETE /api/v2/peq-configs/{{peqConfigUuid}}`。
9. 清理后详情允许断言业务层“未找到”响应；删除接口的 404/不存在结果视为幂等清理成功。

实际公开 API 没有 PEQ 编辑接口，因此首个场景不虚构编辑步骤。后续若产品提供公开编辑接口，再加入创建后的编辑与验证。

## PRIVATE 可见性修复

当前 V2 `all` 和 `search` 未完整隔离 PRIVATE 数据。为满足正常业务语义，需要在 `moondrop-service` 修复：

- `GET /api/v2/peq-configs/all` 永不返回 PRIVATE。
- `GET /api/v2/peq-configs/:uuid` 对 PRIVATE 仅允许所有者访问；匿名或其他用户按不存在处理。
- `GET /api/v2/peq-configs/mine` 保持可返回当前用户自己的 PRIVATE。
- 创建继续限制普通用户只能使用 USER 或 PRIVATE。
- 删除继续校验所有权。

这是通用隐私规则，不包含拨测账号、标题前缀或产品 UUID 的特殊判断。

## 安全与失败处理

- Git 不保存真实账号、密码或产品 UUID。
- 编译阶段拒绝未声明变量、无法证明归属的 cleanup 和生产环境不允许的步骤。
- 运行中提取到资源 UUID 后立即持久化加密上下文，支持进程中断后的清理恢复。
- Git 模板同步失败时不修改当前已发布版本，并输出具体文件和校验路径。
- PEQ 测试数据使用唯一标题和 PRIVATE 类型，且始终进入 cleanup。

## 验证

- YAML 解析、Schema 校验、内容摘要和幂等同步单元测试。
- Git 模板编译为现有执行模型的测试。
- PEQ 模板 fixture 测试：变量完整、UUID 提取正确、cleanup 绑定创建步骤。
- PRIVATE 列表不可见、本人详情可见、他人详情不可见的后端测试。
- 同步后场景列表和只读详情页面测试。
- 在本地环境使用专用普通用户和真实稳定产品 UUID 完成一次全链路运行，再允许配置正式环境调度。

## 编译规则

YAML 是编写格式，不是第二套运行时模型。同步命令先把它编译成现有 `ScenarioDefinition`，再校验并持久化：

- 步骤允许显式填写 `id`；缺省时由规范化后的顺序和名称生成稳定 ID，因此调整顺序会被视为场景变更。
- `requiredVariables` 声明模板所需的环境输入，并以空默认值映射到 `definition.variables`，使 Handlebars 能在不绑定具体环境的情况下完成编译校验。
- 请求字段直接映射现有 HTTP 步骤；提取与断言简写分别编译成现有 JSONPath extractor，以及 assertion 的 `source`、`type`、`operator` 字段。
- 创建步骤写入现有 lifecycle 元数据；清理步骤自动写入 `kind: CLEANUP`、`cleanupForStepId`、`retryableCleanup`，保证后续普通步骤失败时仍执行清理。
- 首版只使用执行器已有断言操作符，不增加 `statusIn`，也不执行任意 JavaScript。
- 编译校验按生产环境类型执行最严格的清理规则，变量名集合由 `requiredVariables` 提供。

PEQ 首版主要通过详情接口验证新建资源。只有在现有安全 JSONPath 子集可以表达时，才对 `mine` 数组做成员断言；不会为此开放 `?()` 等脚本过滤。删除后的验证按接口实际业务响应断言 `code`/data，不假设资源不存在一定返回 HTTP 404。

## 来源元数据与同步一致性

Git 场景的 `source`、`source_key`、`source_hash`、模板说明和必填变量声明存放在场景记录中；手工场景的 key/hash 为空。Git 场景的 `source_key` 通过 PostgreSQL 部分唯一索引保证唯一。

`source_hash` 是“编译后的 `ScenarioDefinition` + 会影响运行的模板元数据”稳定序列化后的 SHA-256。仅修改注释、空格或 YAML 键顺序不会产生新版本。

每个模板在单个数据库事务内同步：锁定或唯一占用 `source_key`，比较规范化摘要，仅在摘要变化时创建版本，并原子更新当前版本和摘要。并发同步通过唯一约束与重试收敛，不会为一个来源生成两个当前版本。

`platform` 使用现有唯一字段 `probe_platform.code` 解析，例如 `moondrop-service`。平台不存在或必填变量缺失时，同步直接报校验错误，不会留下半更新数据。

> **范围修订（2026-11-26）**：本设计只允许修改 `api-probe`。不得修改 `moondrop-service` 的 Controller、Service、查询逻辑、PRIVATE 可见性或其他业务代码。文档中任何关于“修复 PRIVATE 通用可见性”的旧描述均已取消，并以本条为准。

## 服务端零改动约束

- `moondrop-service` 作为被拨测的外部平台，只通过其现有公开 API 访问。
- PEQ 场景必须适配当前接口行为，不能依赖新增接口、修改权限或调整 PRIVATE 查询规则。
- 若 PRIVATE 资源无法通过现有公开详情接口完成某项验证，就缩减该断言；不以修改 `moondrop-service` 作为解决办法。
- 拨测创建的数据仍使用独立普通账号、真实稳定的 `peqProductUuid` 和唯一名称，并在 cleanup 中删除。
- 实施范围仅包含 `api-probe` 的模板、同步器、执行器适配、数据库脚本、管理页面和测试。
