// GET /api/agent/openapi —— OpenAPI 3.1 规范（公共，供智能体与开发者编程消费）
import { CREDIT_COSTS, SHAPE_KEYS, MATERIAL_KEYS, SORT_KEYS, LICENSE_SCOPES } from "../../../lib/agent/schema";

export default function handler(req, res) {
	if (req.method !== "GET") {
		res.setHeader("Allow", "GET");
		res.status(405).json({ error: { code: "method_not_allowed", message: "仅支持 GET" } });
		return;
	}
	res.setHeader("Cache-Control", "public, max-age=3600");
	res.status(200).json(buildSpec());
}

function buildSpec() {
	return {
		openapi: "3.1.0",
		info: {
			title: "ArtNFT3D 智能体 API",
			version: "1.0.0",
			description:
				"面向 AI Agent 的 3D NFT 数据接口：搜索作品、获取 3D 生成配方（ArtworkStyle）、浏览标签与设计类型、积分计费、链上持有验证与签名授权书。鉴权方式：Authorization: Bearer <API Key>。MCP 端点：POST /api/agent/mcp（JSON-RPC 2.0）。",
		},
		servers: [{ url: "/" }],
		components: {
			securitySchemes: {
				bearerKey: {
					type: "http",
					scheme: "bearer",
					description: "API Key，通过 POST /api/agent/v1/keys（管理员）创建",
				},
			},
			schemas: {
				Error: {
					type: "object",
					properties: {
						error: {
							type: "object",
							properties: {
								code: { type: "string", examples: ["insufficient_credits"] },
								message: { type: "string" },
							},
						},
					},
				},
				ArtworkSummary: {
					type: "object",
					properties: {
						id: { type: "string" },
						tokenId: { type: "integer" },
						name: { type: "string" },
						nameEn: { type: "string" },
						description: { type: "string" },
						collectionId: { type: "string" },
						designType: {
							type: "object",
							properties: {
								shape: { type: "string", enum: SHAPE_KEYS },
								material: { type: "string", enum: MATERIAL_KEYS },
							},
						},
						labels: { type: "array", items: { type: "string" } },
						priceEth: { type: ["number", "null"] },
						poster: { type: "string", description: "程序化 SVG 海报路径" },
					},
				},
				ArtworkStyle: {
					type: "object",
					description: "3D 生成配方：智能体据此刻在 three.js/WebGL 中重建同一件作品",
					properties: {
						shape: { type: "string", enum: SHAPE_KEYS },
						material: { type: "string", enum: MATERIAL_KEYS },
						palette: {
							type: "array",
							items: { type: "string", pattern: "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$" },
							minItems: 3,
							maxItems: 3,
						},
						speed: { type: "number", minimum: 0, maximum: 5 },
						seed: { type: "integer", minimum: 0, maximum: 2147483647 },
					},
				},
				LicenseIssueRequest: {
					type: "object",
					required: ["contractAddress", "tokenId", "walletAddress", "scope"],
					properties: {
						contractAddress: { type: "string", pattern: "^0x[a-fA-F0-9]{40}$" },
						tokenId: { type: ["string", "integer"] },
						walletAddress: { type: "string", pattern: "^0x[a-fA-F0-9]{40}$" },
						scope: { type: "string", enum: LICENSE_SCOPES },
						useCase: { type: "string", maxLength: 500 },
						durationDays: { type: "integer", minimum: 1, maximum: 365, default: 90 },
						chain: { type: "string", description: "alchemy-sdk Network 枚举名" },
					},
				},
			},
		},
		security: [{ bearerKey: [] }],
		paths: {
			"/api/agent/v1/nfts": {
				get: {
					summary: "搜索 / 列表 3D NFT",
					description: `积分：${CREDIT_COSTS.search}`,
					parameters: [
						{ name: "q", in: "query", schema: { type: "string" }, description: "关键词（名称/描述/作者/标签）" },
						{ name: "shape", in: "query", schema: { type: "string", enum: SHAPE_KEYS } },
						{ name: "material", in: "query", schema: { type: "string", enum: MATERIAL_KEYS } },
						{ name: "labels", in: "query", schema: { type: "string" }, description: "逗号分隔，AND 关系" },
						{ name: "collection", in: "query", schema: { type: "string" } },
						{ name: "minPrice", in: "query", schema: { type: "number" } },
						{ name: "maxPrice", in: "query", schema: { type: "number" } },
						{ name: "sort", in: "query", schema: { type: "string", enum: SORT_KEYS } },
						{ name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
						{ name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 100 } },
					],
					responses: {
						200: { description: "作品摘要列表 + 分页信息" },
						402: { description: "积分不足", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
					},
				},
			},
			"/api/agent/v1/nfts/{id}": {
				get: {
					summary: "单作品完整参数与渲染配方",
					description: `积分：${CREDIT_COSTS.detail}。id 接受 slug 或 tokenId`,
					parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
					responses: {
						200: {
							description: "含 ArtworkStyle 配方、渲染参数、授权条款",
							content: {
								"application/json": {
									schema: {
										type: "object",
										properties: { artwork: { type: "object" }, creditsCharged: { type: "integer" } },
									},
								},
							},
						},
						404: { description: "作品不存在" },
					},
				},
			},
			"/api/agent/v1/nfts/{id}/poster": {
				get: {
					summary: "程序化 SVG 海报（免费，公共）",
					parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
					responses: { 200: { description: "image/svg+xml" } },
				},
			},
			"/api/agent/v1/labels": {
				get: {
					summary: "标签体系（免费，公共）",
					responses: { 200: { description: "四类标签体系" } },
				},
			},
			"/api/agent/v1/design-types": {
				get: {
					summary: "设计类型：6 形状 × 4 材质 + 渲染参数（免费，公共）",
					responses: { 200: { description: "形状与材质枚举" } },
				},
			},
			"/api/agent/v1/collections": {
				get: {
					summary: "合集列表",
					description: `积分：${CREDIT_COSTS.collections}`,
					responses: { 200: { description: "合集列表" } },
				},
			},
			"/api/agent/v1/keys": {
				post: {
					summary: "创建 API Key（管理员）",
					description: "需要 AGENT_ADMIN_API_KEY；明文 Key 仅返回一次",
					requestBody: {
						required: true,
						content: {
							"application/json": {
								schema: {
									type: "object",
									required: ["name"],
									properties: {
										name: { type: "string", maxLength: 100 },
										credits: { type: "integer", minimum: 0, default: 0 },
										scopes: { type: "array", items: { type: "string", enum: ["catalog:read", "license:issue"] } },
									},
								},
							},
						},
					},
					responses: { 201: { description: "创建成功，含明文 Key" } },
				},
				get: {
					summary: "查询当前 Key 余额与用量（免费）",
					responses: { 200: { description: "Key 信息" } },
				},
			},
			"/api/agent/v1/license/issue": {
				post: {
					summary: "持有验证 + 签发 NFT 使用授权书",
					description: `积分：${CREDIT_COSTS.license}。demo 模式跳过链上验证`,
					requestBody: {
						required: true,
						content: {
							"application/json": { schema: { $ref: "#/components/schemas/LicenseIssueRequest" } },
						},
					},
					responses: {
						200: { description: "含授权书 JWT（license）、有效期、验证方式" },
						403: { description: "持有验证失败" },
					},
				},
			},
			"/api/agent/v1/license/validate": {
				post: {
					summary: "验证授权书（免费，公共）",
					requestBody: {
						required: true,
						content: {
							"application/json": {
								schema: {
									type: "object",
									required: ["license"],
									properties: { license: { type: "string" } },
								},
							},
						},
					},
					responses: { 200: { description: "{ valid: boolean, ... }" } },
				},
			},
			"/api/agent/mcp": {
				post: {
					summary: "MCP 端点（JSON-RPC 2.0，Streamable HTTP）",
					description:
						"方法：initialize / ping / tools/list / tools/call。工具：search_3d_nfts、get_3d_nft_params、list_design_types、list_labels、list_collections、issue_nft_license、validate_license、get_credit_balance",
					requestBody: {
						required: true,
						content: {
							"application/json": {
								schema: {
									type: "object",
									properties: {
										jsonrpc: { type: "string", const: "2.0" },
										id: {},
										method: { type: "string" },
										params: { type: "object" },
									},
								},
							},
						},
					},
					responses: { 200: { description: "JSON-RPC 2.0 响应" } },
				},
			},
		},
	};
}
