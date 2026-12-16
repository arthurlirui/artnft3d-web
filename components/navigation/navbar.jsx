import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import styles from "../../styles/Navbar.module.css";
export default function Navbar() {
	return (
		<nav className={styles.navbar}>
			<a href="https://alchemy.com/?a=create-web3-dapp" target={"_blank"}>
				<img
					className={styles.alchemy_logo}
					src="/ArtNFT3D.svg"
				></img>
			</a>
			<div className={styles.navRight}>
				<Link href="/agent-docs" className={styles.apiLink}>
					智能体 API
				</Link>
				<ConnectButton></ConnectButton>
			</div>
		</nav>
	);
}
