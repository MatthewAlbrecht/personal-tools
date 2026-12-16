import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "~/env";
import { signSessionCookie, verifySessionCookie } from "~/lib/session-cookie";
import { LineupWheel } from "./_components/lineup-wheel";

export default async function LineupWheelPage(): Promise<React.ReactElement> {
	const session = await verifySessionCookie(
		(await cookies()).get("session")?.value,
		env.SESSION_SECRET,
	);
	if (!session) redirect("/login?next=/lineup-wheel");
	// Give Convex a wheel-only token with the same expiry as the HTTP-only session.
	const token = await signSessionCookie(
		"lineup-wheel",
		env.CONVEX_SERVER_SECRET,
		session.issuedAt,
	);
	return <LineupWheel token={token} />;
}
