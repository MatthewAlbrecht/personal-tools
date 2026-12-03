"use client";

import { useParams } from "next/navigation";
import { YearListView } from "../../_components/year-list-view";
import { useAlbums } from "../../_context/albums-context";

export default function YearListPage() {
	const params = useParams<{ year: string }>();
	const { userId } = useAlbums();
	const year = Number(params?.year);

	if (!/^\d{4}$/.test(params?.year ?? "")) {
		return (
			<p className="text-muted-foreground text-sm">
				Year lists live at /albums/list/ and a four-digit year.
			</p>
		);
	}
	if (!userId) return null;

	return <YearListView key={year} userId={userId} year={year} />;
}
