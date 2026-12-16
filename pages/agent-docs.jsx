import Head from "next/head";
import styles from "../styles/AgentDocs.module.css";

const ENDPOINTS = [
	{ method: "GET", path: "/api/agent/v1/nfts", cost: "1", desc: "搜索 / 列表：q、shape、material、labels、collection、minPrice/maxPrice、sort、分页", auth: "Key" },
	{ method: "GET", path: "/api/agent/v1/nfts/:id", cost: "2", desc: "单作品完整生成配方（ArtworkStyle + 渲染参数 + 授权条款）；:id 接受 slug 或 tokenId", auth: "Key" },
	{ method: "GET", path: "/api/agent/v1/nfts/:id/poster", cost: "0", desc: "由配方程序化生成的 SVG 海报预览", auth: "公共" },
	{ method: "GET", path: "/api/agent/v1/labels", cost: "0", desc: "标签体系（主题/材质感/风格/稀有度）", auth: "公共" },
	{ method: "GET", path: "/api/agent/v1/design-types", cost: "0", desc: "6 形状 × 4 材质设计类型 + three.js 渲染参数", auth: "公共" },
	{ method: "GET", path: "/api/agent/v1/collections", cost: "1", desc: "合集列表（含合约地址、底价、交易量）", auth: "Key" },
	{ method: "POST", path: "/api/agent/v1/license/issue", cost: "10", desc: "链上持有验证 → 签发 NFT 使用授权书（JWT）", auth: "Key + license:issue" },
	{ method: "POST", path: "/api/agent/v1/license/validate", cost: "0", desc: "验证授权书签名与有效期（可离线自行验签）", auth: "公共" },
	{ method: "POST", path: "/api/agent/v1/keys", cost: "—", desc: "管理员创建 API Key（预充积分 + scope 白名单）", auth: "管理员" },
	{ method: "GET", path: "/api/agent/v1/keys", cost: "0", desc: "查询当前 Key 余额与用量", auth: "Key" },
	{ method: "POST", path: "/api/agent/mcp", cost: "同 REST", desc: "MCP 端点（JSON-RPC 2.0）：initialize / tools/list / tools/call", auth: "Key" },
	{ method: "GET", path: "/api/agent/openapi", cost: "0", desc: "OpenAPI 3.1 规范（机器可读）", auth: "公共" },
];

const MCP_TOOLS = [
	"search_3d_nfts", "get_3d_nft_params", "list_design_types", "list_labels",
	"list_collections", "issue_nft_license", "validate_license", "get_credit_balance",
];

export default function AgentDocs() {
	return (
		<div className={styles.page}>
			<Head>
				<title>ArtNFT3D 智能体 API 文档</title>
				<meta name="description" content="面向 AI Agent 的 3D NFT 数据接口：搜索、生成配方、标签体系、积分计费与签名授权书" />
			</Head>

			<h1>
				ArtNFT3D 智能体 API
				<span className={styles.badge}>REST + MCP</span>
			</h1>
			<p className={styles.subtitle}>
				面向 AI Agent 与开发者的 3D NFT 数据接口：搜索作品、获取 3D 生成配方、浏览标签与设计类型，
				按积分计费，并通过链上持有验证签发 NFT 使用授权书。
			</p>

			<h2>快速开始</h2>
			<pre><code>{`# 1. 创建 API Key（管理员密钥见环境变量 AGENT_ADMIN_API_KEY）
curl -X POST http://localhost:3000/api/agent/v1/keys \\
  -H "Authorization: Bearer $AGENT_ADMIN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "my-agent", "credits": 100}'
# → { "key": "art3d_xxx..." }  明文 Key 仅此一次返回，请立即保存

# 2. 搜索赛博朋克风格的水晶作品（1 积分）
curl "http://localhost:3000/api/agent/v1/nfts?shape=crystal&labels=赛博朋克" \\
  -H "Authorization: Bearer art3d_xxx..."

# 3. 获取完整 3D 生成配方（2 积分）
curl http://localhost:3000/api/agent/v1/nfts/plasma-knot \\
  -H "Authorization: Bearer art3d_xxx..."

# 4. 为持有者签发使用授权书（10 积分，demo 模式跳过链上验证）
curl -X POST http://localhost:3000/api/agent/v1/license/issue \\
  -H "Authorization: Bearer art3d_xxx..." -H "Content-Type: application/json" \\
  -d '{"contractAddress":"0x1a2b...3b4c","tokenId":3,
       "walletAddress":"0xYourWallet...","scope":"commercial","useCase":"电商 3D 展示"}'`}</code></pre>

			<h2>端点一览</h2>
			<table>
				<thead>
					<tr><th>方法</th><th>路径</th><th>积分</th><th>说明</th><th>鉴权</th></tr>
				</thead>
				<tbody>
					{ENDPOINTS.map((e) => (
						<tr key={e.method + e.path}>
							<td><code>{e.method}</code></td>
							<td><code>{e.path}</code></td>
							<td><span className={e.cost === "0" ? `${styles.tag} ${styles.free}` : styles.tag}>{e.cost}</span></td>
							<td>{e.desc}</td>
							<td>{e.auth}</td>
						</tr>
					))}
				</tbody>
			</table>

			<h2>计费与验证</h2>
			<ul>
				<li>所有计费端点先校验参数、再扣积分、后执行；免费端点（<span className={styles.tag}>0</span>）不扣积分</li>
				<li>余额不足返回 <code>402 insufficient_credits</code>；每 Key 限流 60 次/分钟（<code>429</code>）</li>
				<li>Key 权限分两个 scope：<code>catalog:read</code>（查询）与 <code>license:issue</code>（签发授权书）</li>
				<li>服务端只存 Key 的 SHA-256 哈希，明文仅在创建时返回一次</li>
			</ul>

			<h2>3D 生成配方（ArtworkStyle）</h2>
			<p>
				每件作品的 <code>style</code> 字段是完整的程序化生成配方，与渲染器（three.js）参数一一对应，
				智能体获取后可在任意 WebGL 环境重建同一件作品：
			</p>
			<pre><code>{`{
  "shape":    "torusKnot",            // 6 种几何形状之一
  "material": "metal",                // 4 种材质之一
  "palette":  ["#ff8800", "#ff0055", "#2b0a00"],  // 主色/辅色/环境色
  "speed":    1.4,                    // 旋转速度倍率
  "seed":     100003                  // 确定性变化种子
}`}</code></pre>
			<p>
				形状与材质的枚举及渲染参数见 <code>GET /api/agent/v1/design-types</code>（免费）。
			</p>

			<h2>MCP 接入（智能体原生）</h2>
			<p>端点 <code>POST /api/agent/mcp</code>（JSON-RPC 2.0 / Streamable HTTP），可用工具：</p>
			<p>{MCP_TOOLS.map((t) => <code key={t} style={{ marginRight: "0.5rem" }}>{t}</code>)}</p>
			<p>客户端配置示例（Claude Desktop / 通用 MCP HTTP 客户端）：</p>
			<pre><code>{`{
  "mcpServers": {
    "artnft3d": {
      "url": "https://your-domain/api/agent/mcp",
      "headers": { "Authorization": "Bearer art3d_xxx..." }
    }
  }
}`}</code></pre>

			<h2>授权书（License）</h2>
			<ul>
				<li>签发：验证钱包链上持有该 NFT（<code>AGENT_DEMO_MODE=false</code> 时走 Alchemy 真实验证）→ 签发 HS256 JWT</li>
				<li>载荷包含：合约地址、tokenId、持有者钱包、授权范围（display / render / commercial / derivative）、用途、有效期</li>
				<li>验证：<code>POST /api/agent/v1/license/validate</code>，或用 <code>AGENT_LICENSE_SECRET</code> 在应用侧离线验签</li>
			</ul>

			<div className={styles.note}>
				环境变量配置见 <code>.env.example</code>：管理员密钥（AGENT_ADMIN_API_KEY）、授权书签名密钥
				（AGENT_LICENSE_SECRET）、演示模式开关（AGENT_DEMO_MODE）等。
			</div>
		</div>
	);
}
