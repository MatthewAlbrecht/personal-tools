"use client";

import { format } from "date-fns";
import { ArrowDownAZ, ExternalLink, Shuffle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "~/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { nextSpinRotation, sliceAtPointer } from "~/lib/lineup-wheel/wheel";
import { cn } from "~/lib/utils";
import { SpinWheel } from "./_components/spin-wheel";
import { INITIAL_RESULTS, LINEUP, type LineupArtist } from "./_utils/lineup";

type SpinResult = { name: string; at: number | null };

export default function LineupWheelPage(): React.ReactElement {
	const [order, setOrder] = useState<string[]>(() =>
		LINEUP.map((artist) => artist.name),
	);
	const [excluded, setExcluded] = useState<string[]>(() =>
		INITIAL_RESULTS.map(({ name }) => name),
	);
	const [results, setResults] = useState<SpinResult[]>(INITIAL_RESULTS);
	const [rotation, setRotation] = useState(0);
	const [spinning, setSpinning] = useState(false);
	// Kept after the dialog closes so its content doesn't blank out mid-fade.
	const [winner, setWinner] = useState<LineupArtist | null>(null);
	const [winnerOpen, setWinnerOpen] = useState(false);
	const tabListRef = useRef<HTMLDivElement>(null);

	const onWheel = order
		.filter((name) => !excluded.includes(name))
		.map((name) => ARTISTS_BY_NAME.get(name))
		.filter((artist): artist is LineupArtist => artist !== undefined);

	function spin() {
		if (spinning || winnerOpen || onWheel.length === 0) return;
		const next = nextSpinRotation(rotation, onWheel.length);
		setRotation(next);
		// With reduced motion the wheel has no transition, so no transitionend
		// will arrive: it jumps to the stop and the winner shows at once.
		if (prefersReducedMotion()) {
			announceWinner(next);
		} else {
			setSpinning(true);
		}
	}

	function finishSpin() {
		if (!spinning) return;
		setSpinning(false);
		announceWinner(rotation);
	}

	function announceWinner(stoppedAt: number) {
		const picked = onWheel[sliceAtPointer(stoppedAt, onWheel.length)];
		if (!picked) return;
		setWinner(picked);
		setWinnerOpen(true);
		setResults((current) => [
			{ name: picked.name, at: Date.now() },
			...current,
		]);
	}

	function removeWinner() {
		if (winner) setExcluded((current) => [...current, winner.name]);
		setWinnerOpen(false);
	}

	// Radix skips links when picking initial focus; start on Spotify, not Remove.
	function focusSpotify(event: Event) {
		const link = document.getElementById(SPOTIFY_LINK_ID);
		if (!link) return;
		event.preventDefault();
		// preventScroll keeps the winner's name in view when the dialog is height-capped.
		link.focus({ preventScroll: true });
	}

	function returnFocus(event: Event) {
		const wheel = document.getElementById(SPIN_SHORTCUT_TARGET);
		// The restore button is unmounted when the Results tab is showing; then
		// fall back to the selected tab, so focusing doesn't switch tabs.
		const target =
			wheel instanceof HTMLButtonElement && !wheel.disabled
				? wheel
				: (document.getElementById(PUT_BACK_ID) ??
					tabListRef.current?.querySelector<HTMLElement>(
						'[role="tab"][data-state="active"]',
					));
		if (!target) return;
		event.preventDefault();
		// Don't scroll the page back up to the wheel after a shortcut spin.
		target.focus({ preventScroll: true });
	}

	function toggleArtist(name: string, included: boolean) {
		setExcluded((current) =>
			included ? current.filter((n) => n !== name) : [...current, name],
		);
	}

	// Syncs with the window's keyboard: Ctrl/Cmd+Enter spins from anywhere on the page.
	useEffect(() => {
		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
				event.preventDefault();
				document.getElementById(SPIN_SHORTCUT_TARGET)?.click();
			}
		}
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, []);

	return (
		<div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
			<div className="flex flex-col gap-4">
				<div>
					<h1 className="font-display font-semibold text-3xl">Lineup Wheel</h1>
					<p className="text-muted-foreground">
						Spin to pick who to listen to next.
					</p>
				</div>
				<div className="pb-8">
					<SpinWheel
						artists={onWheel}
						rotation={rotation}
						spinning={spinning}
						onSpin={spin}
						onSpinEnd={finishSpin}
						holdZoom={winnerOpen}
						buttonId={SPIN_SHORTCUT_TARGET}
					/>
				</div>
			</div>

			<Tabs defaultValue="entries" className="min-w-0">
				<TabsList ref={tabListRef} className="w-full">
					<TabsTrigger value="entries">
						Entries <Count value={onWheel.length} />
					</TabsTrigger>
					<TabsTrigger value="results">
						Results <Count value={results.length} />
					</TabsTrigger>
				</TabsList>

				<TabsContent value="entries" className="flex flex-col gap-3">
					<div className="flex flex-wrap gap-2">
						<Button
							variant="outline"
							size="sm"
							disabled={spinning}
							onClick={() => setOrder((current) => shuffled(current))}
						>
							<Shuffle /> Shuffle
						</Button>
						<Button
							variant="outline"
							size="sm"
							disabled={spinning}
							onClick={() =>
								setOrder((current) =>
									[...current].sort((a, b) =>
										a.localeCompare(b, undefined, { sensitivity: "base" }),
									),
								)
							}
						>
							<ArrowDownAZ /> Sort
						</Button>
						<Button
							variant="ghost"
							size="sm"
							id={PUT_BACK_ID}
							disabled={spinning || excluded.length === 0}
							onClick={() => setExcluded([])}
						>
							Put everyone back
						</Button>
					</div>
					<ul className="max-h-[70vh] overflow-y-auto rounded-md border p-1">
						{order.map((name) => {
							const included = !excluded.includes(name);
							const id = `artist-${slug(name)}`;
							return (
								<li key={name}>
									<label
										htmlFor={id}
										className={cn(
											"flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted",
											!included && "text-muted-foreground line-through",
										)}
									>
										<Checkbox
											id={id}
											checked={included}
											disabled={spinning}
											onCheckedChange={(checked) =>
												toggleArtist(name, checked === true)
											}
										/>
										{name}
									</label>
								</li>
							);
						})}
					</ul>
				</TabsContent>

				<TabsContent value="results" className="flex flex-col gap-3">
					{results.length === 0 ? (
						<p className="py-6 text-center text-muted-foreground text-sm">
							No spins yet.
						</p>
					) : (
						<>
							<ol className="flex flex-col divide-y rounded-md border">
								{results.map((result, index) => (
									<li
										key={`${result.at}-${result.name}`}
										className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm"
									>
										<span>
											<span className="mr-2 text-muted-foreground tabular-nums">
												{results.length - index}.
											</span>
											{result.name}
										</span>
										<span className="shrink-0 text-muted-foreground text-xs tabular-nums">
											{result.at === null
												? "Earlier"
												: format(result.at, "h:mm a")}
										</span>
									</li>
								))}
							</ol>
							<Button
								variant="ghost"
								size="sm"
								className="self-start"
								onClick={() => setResults([])}
							>
								Clear results
							</Button>
						</>
					)}
				</TabsContent>
			</Tabs>

			<Dialog open={winnerOpen} onOpenChange={setWinnerOpen}>
				<DialogContent
					className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
					onOpenAutoFocus={focusSpotify}
					onCloseAutoFocus={returnFocus}
				>
					<DialogHeader>
						<DialogDescription>We have a winner!</DialogDescription>
						<DialogTitle className="py-4 text-center font-display text-4xl">
							{winner?.name}
						</DialogTitle>
					</DialogHeader>
					{/* Spotify comes first in tab order; row-reverse puts it on the right. */}
					<DialogFooter className="flex-col gap-2 sm:flex-row-reverse sm:justify-start">
						{winner ? (
							<a
								href={spotifyHref(winner)}
								target="_blank"
								rel="noreferrer"
								id={SPOTIFY_LINK_ID}
								className={buttonVariants()}
							>
								<ExternalLink />
								{winner.spotifyId ? "Open in Spotify" : "Search Spotify"}
							</a>
						) : null}
						<Button variant="outline" onClick={removeWinner}>
							Remove from wheel
						</Button>
						<Button variant="ghost" onClick={() => setWinnerOpen(false)}>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

function Count({ value }: { value: number }): React.ReactElement {
	return (
		<span className="rounded-full bg-muted px-1.5 text-muted-foreground text-xs tabular-nums">
			{value}
		</span>
	);
}

const SPIN_SHORTCUT_TARGET = "lineup-wheel-spin";
const PUT_BACK_ID = "lineup-wheel-put-back";
const SPOTIFY_LINK_ID = "lineup-wheel-spotify";

const ARTISTS_BY_NAME = new Map(LINEUP.map((artist) => [artist.name, artist]));

function shuffled<T>(items: T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
	}
	return copy;
}

function slug(name: string): string {
	return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function spotifyHref(artist: LineupArtist): string {
	return artist.spotifyId
		? `https://open.spotify.com/artist/${artist.spotifyId}`
		: `https://open.spotify.com/search/${encodeURIComponent(artist.name)}/artists`;
}

function prefersReducedMotion(): boolean {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
