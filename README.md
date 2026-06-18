# 霓链 · NeoChain — 基于区块链的众筹系统

## 项目简介

基于以太坊智能合约的去中心化众筹平台。用户可以在链上创建众筹项目、捐赠资金，合约根据截止时间与筹款目标自动判定项目成败，并执行资金分配。支持里程碑式阶段性资金释放与早期支持者奖励机制。

## 技术栈

| 层级 | 技术 |
|------|------|
| 区块链 | Hardhat + Solidity 0.8.27（`viaIR` 编译管线） |
| 本地网络 | Hardhat Network |
| 前端框架 | React |
| Web3 交互 | ethers.js v6 |
| 动画 | Motion (Framer Motion) |
| 钱包 | MetaMask |
| 字体 | ZCOOL KuaiLe (展示) + JetBrains Mono (等宽) + 系统中文栈 |

## 设计系统

**设计方向：霓虹暗域 (Cyberpunk Brutalist)**

| 元素 | 规格 |
|------|------|
| 底色 | `#05080f` 深空黑 |
| 主色调 | 霓虹青 `#00e5ff` |
| 行动色 | 琥珀 `#ffb74d` |
| 警示色 | 赤红 `#ff5252` |
| 质感 | 扫描线叠层 + SVG 噪点纹理 + 径向光晕背景 |
| 动效 | 卡片交错入场、hover 发光上浮、进度条辉光、按钮扫光 |

## 项目结构

```
Final/
├── contracts/
│   └── Crowdfunding.sol          # 众筹智能合约
├── scripts/
│   ├── deploy.js                 # 合约部署脚本
│   ├── donate-test.js            # 测试脚本：批量捐赠（项目 #1）
│   ├── donate-test2.js           # 测试脚本：同用户创建项目 #2 + 批量捐赠
│   ├── refund-test.js            # 测试脚本：里程碑 + 退款按比例分配验证
│   └── balances.js               # 查询工具：所有账户 ETH 余额
├── hardhat.config.js             # Hardhat 配置（viaIR + optimizer）
├── package.json                  # 根项目依赖与 npm scripts
├── README.md                     # 本文件
└── frontend/                     # React 前端
    ├── index.html                # 入口 HTML（含谷歌字体加载）
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx              # React 入口
        ├── App.jsx               # 路由配置
        ├── App.css               # 全局组件样式（19.5KB）
        ├── index.css             # CSS 变量 / 纹理叠加 / 动效
        ├── utils/
        │   ├── contract.js       # 合约 ABI 和部署地址
        │   └── helpers.js        # 格式化、查询辅助函数
        ├── hooks/
        │   ├── useWallet.js      # MetaMask 钱包连接 Hook
        │   └── useContract.js    # 合约实例 Hook
        ├── components/
        │   ├── Navbar.jsx        # 导航栏（霓链 / 项目广场 / 发起众筹 / 钱包）
        │   ├── ProjectCard.jsx   # 项目卡片（发光边框、进度条、状态徽章）
        │   ├── DonorList.jsx     # 捐赠者列表（早鸟徽章）
        │   └── MilestoneList.jsx # 里程碑列表（菱形指示点）
        └── pages/
            ├── HomePage.jsx           # 项目广场（全部 / 进行中 / 已成功 / 已失败）
            ├── CreateProjectPage.jsx  # 发起众筹（含里程碑配置）
            └── ProjectDetailPage.jsx  # 项目详情（捐赠 / 结束 / 退款 / 里程碑）
```

## 功能说明

### 1. 项目创建
- 提交项目名称、描述、筹款目标（ETH）、筹款期限（**秒级精度**，方便快速测试）
- 可选设置里程碑（描述 + 释放百分比，总和不超过 100%）
- 合约自动为每个项目分配唯一 ID，记录创建者地址
- **同一用户可创建多个项目**，互不干扰

### 2. 资金捐赠
- 在项目详情页输入 ETH 数量进行捐赠（任何人可捐，含项目发起人）
- 合约记录每个捐赠者的地址和捐赠金额，支持重复捐赠
- **前 10 位首次捐赠者**获得「早鸟」徽章

### 3. 早期支持者奖励（加分项）
- 每个项目独立追踪，前 10 个**首次捐赠地址**自动标记为 `isEarlySupporter`
- 通过 `getDonors(id)` 和 `isEarlySupporter(projectId, donor)` 查询
- 前端在捐赠者列表中显示琥珀色「早鸟」标签
- 徽章为链上永久记录，可作为未来空投或社区权益的凭证

### 4. 里程碑释放（加分项）
- 项目进行中，创建者可标记里程碑为「已完成」
- 合约按 `goal × releasePercent / 100` 释放资金给创建者
- 已释放资金不可退款

### 5. 筹款结束逻辑
- 截止日期到达后，**任何人**均可调用合约结束项目
- **达到或超过目标**：剩余未释放资金全部转给项目发起人
- **未达到目标**：捐赠者可提取退款。**按比例退还未释放部分**：
  ```
  退款 = 捐赠额 × (总筹款 - 已释放) / 总筹款
  ```
  确保合约余额不被透支（兼容里程碑已释放场景）

### 6. 项目展示与筛选
- 首页展示所有项目卡片，支持按状态筛选（全部 / 进行中 / 已成功 / 已失败）
- 项目详情页展示：目标金额、已筹金额、进度条、**秒级倒计时**、捐赠者列表、里程碑状态
- 项目卡片上实时显示「已达标」标记（进度 ≥ 100%）

## 运行指南

### 前置要求

- Node.js >= 18
- MetaMask 浏览器扩展

### 第一步：安装依赖

```bash
cd Final

# 安装 Hardhat 合约依赖
npm install

# 安装前端依赖
cd frontend
npm install
cd ..
```

### 第二步：启动本地区块链

首先启动一个持久运行的本地链（**必须保持此终端运行**）：

```bash
npx hardhat node
```

启动后终端输出 20 个测试账户（每个 10000 ETH）及 RPC 地址 `http://127.0.0.1:8545`。

### 第三步：部署合约

打开另一个终端，将合约部署到运行中的节点：

```bash
# 连接到运行中的 Hardhat 节点（推荐，状态持久化）
npm run deploy:localhost
```

部署成功后会输出合约地址，例如：

```
Crowdfunding deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### 第四步：配置前端合约地址

编辑 `frontend/src/utils/contract.js`，将 `CONTRACT_ADDRESS` 改为上一步输出的合约地址：

```js
export const CONTRACT_ADDRESS = "0x你的合约地址";
```

### 第五步：启动前端

```bash
cd frontend
npm run dev
```

浏览器访问 `http://localhost:5173`。

### 第六步：连接 MetaMask

1. 打开 MetaMask → 添加自定义网络（如使用 Hardhat Network）：
   - 网络名称：`Hardhat Local`
   - RPC URL：`http://127.0.0.1:8545`
   - 链 ID：`1337`
   - 货币符号：`ETH`

2. 导入测试账户：
   - MetaMask → 导入账户 → 粘贴 Hardhat Node 终端中输出的任一私钥

3. 切换多个账户可模拟创建者与捐赠者不同身份的操作流程。

## 操作流程

1. **连接钱包**：点击右上角「连接钱包」→ MetaMask 授权
2. **切换账户**：点击地址栏展开下拉 → 选择「切换账户」→ MetaMask 选账户
3. **发起众筹**：导航栏「发起众筹」→ 填写项目信息与里程碑 → 提交
4. **捐赠资金**：项目详情页 → 输入金额 → 点击「立即捐赠」→ 确认
5. **完成里程碑**（仅创建者）：点击里程碑的「标记完成」
6. **结束项目**：截止日期过后 → 项目详情页点击「结束项目」
7. **提取退款**（失败项目）：进入失败项目详情页 → 点击「提取退款」

## 测试脚本

| 命令 | 说明 |
|------|------|
| `npm run donate-test` | 创建项目 #1 + 19 个账户批量捐赠 |
| `npm run donate-test2` | 同一用户创建项目 #2 + 批量捐赠 |
| `npm run refund-test` | 验证里程碑释放后按比例退款 |
| `npm run balances` | 查询所有 20 个账户 ETH 余额 |

> 测试脚本需要在合约已部署的 Hardhat 节点上运行。

## 合约接口摘要

> 说明：为规避 Solidity ABI 编码栈深度问题，取消返回大型 struct 的函数，改为多个小函数组合查询。前端 `helpers.js` 自动合并调用结果。

| 函数 | 说明 |
|------|------|
| `createProject(name, desc, goal, seconds, milestones, percents)` | 发起众筹项目（期限单位为秒） |
| `donate(projectId)` payable | 捐赠 ETH |
| `endProject(projectId)` | 结束项目（截止后任何人可调用） |
| `claimRefund(projectId)` | 失败后按比例退款（未释放部分） |
| `completeMilestone(projectId, index)` | 创建者标记里程碑完成，释放对应比例资金 |
| `getAllProjectMeta()` | 获取全部项目数值字段（id/goal/deadline/status 等 8 个并行数组） |
| `getAllProjectNames()` | 获取全部项目名称和描述 |
| `getProjectMeta(id)` | 获取单个项目数值字段 |
| `getProjectName(id)` | 获取单个项目名称和描述 |
| `getDonors(id)` | 获取项目捐赠者列表（含早鸟标记） |
| `getMilestones(id)` | 获取项目里程碑列表 |
| `isEarlySupporter(projectId, donor)` | 查询捐赠者是否为早鸟支持者 |
| `donations(projectId, donor)` | 查询指定捐赠者的捐赠金额 |
| `projectCount()` | 获取当前项目总数 |

## 常见问题

### 创建项目 / 页面加载无响应

检查以下几点：

1. **合约是否已部署** — 必须先在运行中的 Hardhat 节点上执行 `npm run deploy:localhost`，不能用 `deploy:hardhat`
2. **合约地址是否匹配** — 部署后输出的地址需要与 `frontend/src/utils/contract.js` 中的 `CONTRACT_ADDRESS` 一致
3. **MetaMask 网络是否正确** — 确认使用的是 `localhost:8545` / 链 ID `1337` 而非以太坊主网
4. **账户是否有 ETH** — 导入 Hardhat 测试私钥后，账户应显示 10000 ETH

### MetaMask 显示 nonce 错误 / 交易卡住

在 MetaMask 中：设置 → 高级 → 重置账户（这会清除交易历史但不影响余额）。

### 页面卡在"就绪中..."

确认 Google 字体能正常加载（已设置非阻塞回退），或检查 MetaMask 扩展是否已启用。

### 项目详情页黑屏

刷新浏览器（`Ctrl + Shift + R`）清除旧版本 JS 缓存。
