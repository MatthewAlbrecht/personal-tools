import type { Metadata } from "next";
import type * as React from "react";

export const metadata: Metadata = {
	title: "Lineup Wheel · moooose",
	description: "Spin a wheel of the festival lineup to pick who to hear next.",
};

export default function LineupWheelLayout({
	children,
}: {
	children: React.ReactNode;
}): React.ReactElement {
	return <div className="px-4 py-6 md:px-6 md:py-8">{children}</div>;
}
