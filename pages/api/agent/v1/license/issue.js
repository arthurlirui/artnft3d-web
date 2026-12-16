// POST /api/agent/v1/license/issue —— 持有验证 + 签发 NFT 使用授权书（10 积分）
// 请求体：{ contractAddress, tokenId, walletAddress, scope, useCase?, durationDays?, chain? }
import { withAgent, requireJsonBody } from "../../../../../lib/agent/http";
import { CREDIT_COSTS } from "../../../../../lib/agent/schema";
import { issueLicense } from "../../../../../lib/agent/service";

export default withAgent(
	{ scope: "license:issue", cost: CREDIT_COSTS.license, endpoint: "license-issue", method: "POST" },
	async (req) => {
		const body = requireJsonBody(req);
		return issueLicense({
			contractAddress: body.contractAddress,
			tokenId: body.tokenId,
			walletAddress: body.walletAddress,
			scope: body.scope,
			useCase: body.useCase,
			durationDays: body.durationDays,
			chain: body.chain,
			artworkId: body.artworkId,
		});
	}
);
