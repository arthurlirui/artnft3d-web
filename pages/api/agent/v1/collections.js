// GET /api/agent/v1/collections —— 合集列表（1 积分）
import { withAgent } from "../../../../lib/agent/http";
import { CREDIT_COSTS } from "../../../../lib/agent/schema";
import { listCollections } from "../../../../lib/agent/service";

export default withAgent(
	{ scope: "catalog:read", cost: CREDIT_COSTS.collections, endpoint: "collections" },
	async () => listCollections()
);
