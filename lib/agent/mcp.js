// MCP（Model Context Protocol）处理器：JSON-RPC 2.0 over HTTP（Streamable HTTP 传输，无状态）
// 智能体客户端（Claude Desktop / Cursor 等）可直接挂载本端点调用工具。
// 工具注册表直接映射 service.js 的业务函数，与 REST 共享同一套鉴权与计费。
// 鉴权与限流在路由层完成一次（见 pages/api/agent/mcp.js），这里只做 scope 校验与积分扣减。

import { CREDIT_COSTS, SHAPE_KEYS, MATERIAL_KEYS, SORT_KEYS, LICENSE_SCOPES } from "./schema";
import {
	searchArtworks,
	getArtwork,
	listDesignTypes,
	listLabels,
	listCollections,
	issueLicense,
	validateLicenseService,
	getKeyInfo,
} from "./service";
import { chargeCredits, ensureCredits } from "./auth";
import { ApiError, forbidden } from "./errors";

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = { name: "artnft3d-agent-api", version: "1.0.0" };

// ---------- 工具注册表 ----------
// 每个工具：name / description / inputSchema（JSON Schema）/ scope / cost / endpoint / run

const TOOLS = [
	{
		name: "search_3d_nfts",
		description:
			"搜索 3D NFT 作品。可按关键词、形状、材质、标签、合集、价格区间过滤，支持排序与分页。返回作品摘要列表（1 积分）。标签体系见 list_labels 工具。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.search,
		endpoint: "search",
		inputSchema: {
			type: "object",
			properties: {
				q: { type: "string", description: "关键词，匹配名称/描述/作者/标签" },
				shape: { type: "string", enum: SHAPE_KEYS, description: "几何形状" },
				material: { type: "string", enum: MATERIAL_KEYS, description: "材质" },
				labels: {
					type: "array",
					items: { type: "string" },
					description: "标签过滤（AND 关系），可用标签见 list_labels 工具",
				},
				collection: { type: "string", description: "合集 id" },
				minPrice: { type: "number", description: "最低价格（ETH）" },
				maxPrice: { type: "number", description: "最高价格（ETH）" },
				sort: { type: "string", enum: SORT_KEYS, description: "排序方式，默认 newest" },
				page: { type: "integer", minimum: 1, description: "页码，默认 1" },
				pageSize: { type: "integer", minimum: 1, maximum: 100, description: "每页数量，默认 20" },
			},
		},
		run: (args = {}) => searchArtworks(args),
	},
	{
		name: "get_3d_nft_params",
		description:
			"获取单件 3D NFT 的完整生成配方：ArtworkStyle（形状/材质/三色板/转速/种子）、渲染参数、属性、授权条款。智能体据此刻在 three.js/WebGL 中重建同一件 3D 作品（2 积分）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.detail,
		endpoint: "detail",
		inputSchema: {
			type: "object",
			properties: {
				id: { type: "string", description: "作品 slug（如 plasma-knot）或 tokenId（如 3）" },
			},
			required: ["id"],
		},
		run: (args = {}) => getArtwork(args.id),
	},
	{
		name: "list_design_types",
		description: "列出全部设计类型：6 种形状 × 4 种材质的枚举、中英文描述与渲染参数（免费）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.taxonomy,
		endpoint: "design-types",
		inputSchema: { type: "object", properties: {} },
		run: () => listDesignTypes(),
	},
	{
		name: "list_labels",
		description: "列出标签体系（主题/材质感/风格/稀有度四个类别），供构建 search_3d_nfts 的 labels 过滤条件（免费）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.taxonomy,
		endpoint: "labels",
		inputSchema: { type: "object", properties: {} },
		run: () => listLabels(),
	},
	{
		name: "list_collections",
		description: "列出全部 3D NFT 合集及其合约地址、底价、交易量（1 积分）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.collections,
		endpoint: "collections",
		inputSchema: { type: "object", properties: {} },
		run: () => listCollections(),
	},
	{
		name: "issue_nft_license",
		description:
			"为 NFT 持有者签发使用授权书：先做链上持有验证（demo 模式跳过），再签发带 scope/用途/有效期的签名 JWT（10 积分）。",
		scope: "license:issue",
		cost: CREDIT_COSTS.license,
		endpoint: "license-issue",
		inputSchema: {
			type: "object",
			properties: {
				contractAddress: { type: "string", description: "NFT 合约地址（0x...）" },
				tokenId: { type: ["string", "integer"], description: "Token ID" },
				walletAddress: { type: "string", description: "持有者钱包地址（0x...）" },
				scope: { type: "string", enum: LICENSE_SCOPES, description: "授权范围：display/render/commercial/derivative" },
				useCase: { type: "string", description: "用途说明（可选，最长 500 字符）" },
				durationDays: { type: "integer", minimum: 1, maximum: 365, description: "有效期天数，默认 90" },
				chain: { type: "string", description: "链（alchemy-sdk Network 枚举名，默认 ETH_MAINNET）" },
			},
			required: ["contractAddress", "tokenId", "walletAddress", "scope"],
		},
		run: (args = {}) =>
			issueLicense({
				contractAddress: args.contractAddress,
				tokenId: args.tokenId,
				walletAddress: args.walletAddress,
				scope: args.scope,
				useCase: args.useCase,
				durationDays: args.durationDays,
				chain: args.chain,
			}),
	},
	{
		name: "validate_license",
		description: "验证 NFT 授权书的签名与有效期，返回授权载荷或失败原因（免费）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.validate,
		endpoint: "license-validate",
		inputSchema: {
			type: "object",
			properties: {
				license: { type: "string", description: "授权书 JWT 字符串" },
			},
			required: ["license"],
		},
		run: (args = {}) => {
			const result = validateLicenseService(args.license);
			return result.valid
				? { valid: true, licensePayload: result.licensePayload }
				: result;
		},
	},
	{
		name: "get_credit_balance",
		description: "查询当前 API Key 的剩余积分与各端点用量统计（免费）。",
		scope: "catalog:read",
		cost: CREDIT_COSTS.balance,
		endpoint: "balance",
		inputSchema: { type: "object", properties: {} },
		run: (args, ctx) => getKeyInfo(ctx.keyRecord),
	},
];

const TOOLS_BY_NAME = new Map(TOOLS.map((t) => [t.name, t]));

// ---------- JSON-RPC ----------

function rpcResult(id, result) {
	return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message) {
	return { jsonrpc: "2.0", id, error: { code, message } };
}

// 业务错误（ApiError）作为工具级错误返回（isError: true），不破坏 JSON-RPC 信封
function toolCallError(id, err, tool) {
	if (err instanceof ApiError) {
		return rpcResult(id, {
			isError: true,
			content: [
				{
					type: "text",
					text: JSON.stringify({
						error: { code: err.code, message: err.message },
						tool: tool.name,
						creditsCost: tool.cost,
					}),
				},
			],
		});
	}
	return rpcError(id, -32603, `工具 ${tool.name} 内部错误: ${err.message}`);
}

// ctx: { keyRecord }（鉴权与限流已在路由层完成）
export async function handleMcpRequest(ctx, body) {
	if (body === null || body === undefined || typeof body !== "object") {
		return rpcError(null, -32600, "Invalid Request: 请求体必须是 JSON-RPC 2.0 对象");
	}
	const { id, method } = body;
	if (typeof method !== "string") {
		return rpcError(id ?? null, -32600, "Invalid Request: 缺少 method 字段");
	}

	if (method === "tools/call") {
		const params = body.params || {};
		const tool = TOOLS_BY_NAME.get(params.name);
		if (!tool) {
			return rpcError(id, -32602, `未知工具: ${params.name}，可用工具见 tools/list`);
		}
		try {
			// scope 校验 + 余额预检（与 REST 同一价目），扣款在工具执行成功后进行
			if (tool.scope && !ctx.keyRecord.scopes.includes(tool.scope)) {
				throw forbidden(`需要 scope: ${tool.scope}，当前 Key 仅持有 [${ctx.keyRecord.scopes.join(", ")}]`);
			}
			ensureCredits(ctx.keyRecord, tool.cost);
			const result = await tool.run(params.arguments || {}, ctx);
			chargeCredits(ctx.keyRecord, tool.cost, tool.endpoint);
			return rpcResult(id, {
				content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
			});
		} catch (err) {
			return toolCallError(id, err, tool);
		}
	}

	switch (method) {
		case "initialize":
			return rpcResult(id, {
				protocolVersion: PROTOCOL_VERSION,
				capabilities: { tools: {} },
				serverInfo: SERVER_INFO,
				instructions:
					"ArtNFT3D 智能体 API：先用 list_labels / list_design_types 了解体系，再用 search_3d_nfts 搜索，get_3d_nft_params 获取 3D 生成配方，issue_nft_license 签发使用授权。",
			});
		case "ping":
			return rpcResult(id, {});
		case "tools/list":
			return rpcResult(id, {
				tools: TOOLS.map(({ name, description, inputSchema }) => ({
					name,
					description,
					inputSchema,
				})),
			});
		default:
			return rpcError(id, -32601, `Method not found: ${method}`);
	}
}

export function mcpParseErrorResponse() {
	return rpcError(null, -32700, "Parse error: 请求体不是合法 JSON");
}
