import { parseAbi } from "viem";

/**
 * ABI of contracts/contracts/ArtNFT3D.sol — parsed into a typed Abi so
 * viem/wagmi can validate every call site. Keep in sync with Solidity.
 */
export const ART_NFT_3D_ABI = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function nextTokenId() view returns (uint256)",
  "function mintPrice() view returns (uint256)",
  "function mint(string memory _tokenURI) payable returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string memory)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function priceOf(uint256 tokenId) view returns (uint256)",
  "function list(uint256 tokenId, uint256 price)",
  "function unlist(uint256 tokenId)",
  "function buy(uint256 tokenId) payable",
  "function royaltyInfo(uint256 tokenId, uint256 salePrice) view returns (address, uint256)",
  "function setMintPrice(uint256 _mintPrice)",
  "function setDefaultRoyalty(address receiver, uint96 feeNumerator)",
  "function withdraw()",
  "event Minted(address indexed to, uint256 indexed tokenId, string tokenURI)",
  "event Listed(uint256 indexed tokenId, address indexed seller, uint256 price)",
  "event Unlisted(uint256 indexed tokenId)",
  "event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price)",
]);
