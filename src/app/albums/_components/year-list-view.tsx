"use client";

import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SyncAlbumsButton } from "~/components/sync-albums-button";
import { Button } from "~/components/ui/button";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "~/components/ui/command";
import { Kbd, KbdGroup } from "~/components/ui/kbd";
import { Skeleton } from "~/components/ui/skeleton";
import { fuzzyFilter } from "~/lib/fuzzy-filter";
import { cn } from "~/lib/utils";
import { insertPosition, movePositions } from "~/lib/year-list-order";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useAlbums } from "../_context/albums-context";

type EntryId = Id<"albumYearListEntries">;
type PoolHit = {
	poolId: Id<"albumYearPool">;
	albumId: Id<"spotifyAlbums">;
	name: string;
	artistName: string;
};

export function YearListView({
	userId,
	year,
}: {
	userId: string;
	year: number;
}) {
	const data = useQuery(api.yearList.list, { userId, year });
	const pool = useQuery(api.yearList.pool, { userId, year });
	// A sync brings in new listens, and new listens join the pool.
	const { isConnected, isSyncing, syncHistory, lastSyncRun } = useAlbums();
	const [selectedId, setSelectedId] = useState<EntryId | null>(null);
	const selectedRowRef = useRef<HTMLButtonElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	// Albums being added, so the optimistic row can show their names before
	// the server answers.
	const pendingRef = useRef(new Map<string, PoolHit>());

	const entries = data?.entries ?? [];
	const selectedIndex = entries.findIndex((e) => e._id === selectedId);
	const listedAlbumIds = new Set(entries.map((e) => e.albumId));
	const unlisted = pool?.filter((hit) => !listedAlbumIds.has(hit.albumId));

	const add = useMutation(api.yearList.add).withOptimisticUpdate(
		(store, args) => {
			const current = store.getQuery(api.yearList.list, {
				userId: args.userId,
				year: args.year,
			});
			const pending = pendingRef.current.get(args.poolId);
			if (!current || !pending) return;
			const index = insertIndex(
				current.entries,
				args.afterEntryId,
				args.beforeEntryId ?? null,
			);
			const { position, renumber } = insertPosition(
				current.entries.map((e) => e.position),
				index,
			);
			const entries = current.entries.map((e, i) =>
				renumber ? { ...e, position: renumber[i] ?? e.position } : e,
			);
			entries.splice(index, 0, {
				_id: optimisticIdFor(args.poolId),
				poolId: args.poolId,
				albumId: pending.albumId,
				name: pending.name,
				artistName: pending.artistName,
				position,
			});
			store.setQuery(
				api.yearList.list,
				{ userId: args.userId, year: args.year },
				{ ...current, entries },
			);
		},
	);

	// Each press computes from the list as it stands, optimistic moves
	// included, so rapid presses stack instead of snapping back.
	const move = useMutation(api.yearList.move).withOptimisticUpdate(
		(store, args) => {
			const listArgs = { userId: args.userId, year: args.year };
			const current = store.getQuery(api.yearList.list, listArgs);
			if (!current) return;
			const changes = new Map(
				movePositions(
					current.entries.map((e) => ({ id: e._id, position: e.position })),
					args.entryId,
					args.by,
				).map((c) => [c.id, c.position]),
			);
			if (changes.size === 0) return;
			const entries = current.entries
				.map((e) => ({ ...e, position: changes.get(e._id) ?? e.position }))
				.sort((a, b) => a.position - b.position);
			store.setQuery(api.yearList.list, listArgs, { ...current, entries });
		},
	);

	const remove = useMutation(api.yearList.remove).withOptimisticUpdate(
		(store, args) => {
			const listArgs = { userId: args.userId, year: args.year };
			const current = store.getQuery(api.yearList.list, listArgs);
			if (!current) return;
			store.setQuery(api.yearList.list, listArgs, {
				...current,
				entries: current.entries.filter((e) => e._id !== args.entryId),
			});
		},
	);

	// Adds still in flight, by their optimistic row id, so an add placed
	// after one of them can wait for its real id.
	const inFlightAddsRef = useRef(new Map<EntryId, Promise<EntryId | null>>());

	async function handleAdd(
		hit: PoolHit,
		place?: { afterEntryId: EntryId | null; beforeEntryId: EntryId | null },
	): Promise<void> {
		const optimisticId = optimisticIdFor(hit.poolId);
		const selectedAtPress = selectedId;
		setSelectedId(optimisticId);
		const request = (async (): Promise<EntryId | null> => {
			// Enter pressed again before the last add came back: wait for its
			// real id so this album lands right after it, not at the end.
			const afterEntryId = place
				? place.afterEntryId
				: selectedAtPress && isOptimistic(selectedAtPress)
					? ((await inFlightAddsRef.current.get(selectedAtPress)) ?? null)
					: selectedAtPress;
			pendingRef.current.set(hit.poolId, hit);
			try {
				const entryId = await add({
					userId,
					year,
					poolId: hit.poolId,
					afterEntryId,
					beforeEntryId: place?.beforeEntryId ?? null,
				});
				// Keep any row picked while the add was in flight.
				setSelectedId((prev) => (prev === optimisticId ? entryId : prev));
				return entryId;
			} catch (error) {
				setSelectedId((prev) => (prev === optimisticId ? afterEntryId : prev));
				toast.error(
					error instanceof Error ? error.message : "Couldn't add that album",
				);
				return null;
			} finally {
				pendingRef.current.delete(hit.poolId);
			}
		})();
		inFlightAddsRef.current.set(optimisticId, request);
		try {
			await request;
		} finally {
			inFlightAddsRef.current.delete(optimisticId);
		}
	}

	function handleMove(by: number): void {
		const entry = entries[selectedIndex];
		if (!entry || isOptimistic(entry._id)) return;
		const target = Math.min(
			Math.max(selectedIndex + by, 0),
			entries.length - 1,
		);
		if (target === selectedIndex) return;
		move({ userId, year, entryId: entry._id, by }).catch((error: unknown) => {
			toast.error(
				error instanceof Error ? error.message : "Couldn't move that album",
			);
		});
	}

	async function handleRemove(entry: (typeof entries)[number]): Promise<void> {
		if (isOptimistic(entry._id)) return;
		const index = entries.findIndex((e) => e._id === entry._id);
		// The row that takes its place, or the one above when it was last.
		const nextSelected = entries[index + 1] ?? entries[index - 1] ?? null;
		setSelectedId(nextSelected?._id ?? null);
		try {
			const removed = await remove({ userId, year, entryId: entry._id });
			toast(`Removed ${entry.name}`, {
				description: entry.artistName || undefined,
				action: {
					label: "Undo",
					onClick: () =>
						void handleAdd(
							{
								poolId: removed.poolId,
								albumId: entry.albumId,
								name: entry.name,
								artistName: entry.artistName,
							},
							{
								afterEntryId: removed.afterEntryId,
								beforeEntryId: removed.beforeEntryId,
							},
						),
				},
			});
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Couldn't remove that album",
			);
		}
	}

	// Window keyboard (Rankings board style): ↑/↓ select, Option moves,
	// Backspace removes, `/` focuses the add box. Re-attached each render so
	// the handler always sees the current (optimistic) list.
	useEffect(() => {
		function handleKeyDown(e: KeyboardEvent) {
			const target = e.target;
			if (
				target instanceof HTMLInputElement ||
				target instanceof HTMLTextAreaElement ||
				target instanceof HTMLSelectElement ||
				(target instanceof HTMLElement && target.isContentEditable)
			) {
				return;
			}
			if (e.key === "/") {
				e.preventDefault();
				inputRef.current?.focus();
				return;
			}
			if (e.key === "ArrowUp" || e.key === "ArrowDown") {
				if (e.metaKey || e.ctrlKey || entries.length === 0) return;
				e.preventDefault();
				const step = e.key === "ArrowUp" ? -1 : 1;
				if (e.altKey) {
					handleMove(step * (e.shiftKey ? 10 : 1));
					return;
				}
				const next =
					selectedIndex === -1
						? step === 1
							? 0
							: entries.length - 1
						: Math.min(Math.max(selectedIndex + step, 0), entries.length - 1);
				setSelectedId(entries[next]?._id ?? null);
				return;
			}
			if (e.key === "Backspace" || e.key === "Delete") {
				const entry = entries[selectedIndex];
				if (!entry) return;
				e.preventDefault();
				void handleRemove(entry);
				return;
			}
			if (e.key === "Escape") setSelectedId(null);
		}
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	});

	// Keep the selected row on screen (DOM scroll position).
	useEffect(() => {
		if (selectedIndex === -1) return;
		selectedRowRef.current?.scrollIntoView({ block: "nearest" });
	}, [selectedIndex]);

	return (
		// Both panes scroll on their own below the header on wide screens.
		<div className="flex w-full flex-col [--year-list-top:6.25rem] lg:h-[calc(100dvh-var(--year-list-top))]">
			<header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 pb-4">
				<div className="flex shrink-0 items-baseline gap-4">
					<h1 className="font-[family-name:var(--font-display)] font-medium text-2xl tracking-tight">
						{year} list
					</h1>
					{isConnected ? (
						<SyncAlbumsButton
							isSyncing={isSyncing}
							onSync={() => void syncHistory()}
							lastSyncedAt={lastSyncRun?.completedAt}
						/>
					) : null}
				</div>
				<ShortcutHints />
			</header>

			<div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-2">
				<section aria-label="Not on the list" className="flex min-h-0 flex-col">
					<PaneHeading title="Not on the list" count={unlisted?.length} />
					<AddPane
						year={year}
						unlisted={unlisted}
						inputRef={inputRef}
						onAdd={handleAdd}
					/>
				</section>

				<section aria-label="Ranked" className="flex min-h-0 flex-col">
					<PaneHeading title="Ranked" count={data?.entries.length} />
					<div className="min-h-0 flex-1 overflow-y-auto rounded-lg border bg-card p-1 shadow-xs">
						{data === undefined ? (
							<YearListViewSkeleton />
						) : entries.length === 0 ? (
							<p className="py-10 text-center text-muted-foreground text-sm">
								Pick an album to start your {year} list.
							</p>
						) : (
							<ol aria-label={`${year} list`} className="flex flex-col">
								{entries.map((entry, index) => {
									const isSelected = entry._id === selectedId;
									return (
										<li key={entry._id} className="group relative">
											<Button
												ref={isSelected ? selectedRowRef : undefined}
												variant="ghost"
												tabIndex={-1}
												aria-pressed={isSelected}
												onClick={() => setSelectedId(entry._id)}
												className={cn(
													"h-auto w-full scroll-my-2 justify-start gap-3 py-1.5 pr-10 pl-2 font-normal",
													isSelected &&
														"bg-accent ring-1 ring-ring/40 hover:bg-accent",
												)}
											>
												<span className="w-8 shrink-0 text-right text-muted-foreground tabular-nums">
													{index + 1}
												</span>
												<span className="min-w-0 truncate font-medium">
													{entry.name}
												</span>
												<span className="min-w-0 shrink truncate text-muted-foreground">
													{entry.artistName}
												</span>
											</Button>
											<Button
												variant="ghost"
												size="icon"
												aria-label={`Remove ${entry.name}`}
												onClick={() => void handleRemove(entry)}
												className={cn(
													"-translate-y-1/2 absolute top-1/2 right-1 size-7 text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100",
													isSelected && "opacity-100",
												)}
											>
												<X />
											</Button>
										</li>
									);
								})}
							</ol>
						)}
					</div>
				</section>
			</div>
		</div>
	);
}

function PaneHeading({ title, count }: { title: string; count?: number }) {
	return (
		<h2 className="flex items-baseline gap-2 pb-2 font-medium text-sm">
			{title}
			{count !== undefined ? (
				<span className="text-muted-foreground text-xs tabular-nums">
					{count}
				</span>
			) : null}
		</h2>
	);
}

function AddPane({
	year,
	unlisted,
	inputRef,
	onAdd,
}: {
	year: number;
	unlisted: PoolHit[] | undefined;
	inputRef: React.RefObject<HTMLInputElement | null>;
	onAdd: (hit: PoolHit) => Promise<void>;
}) {
	const [term, setTerm] = useState("");
	const filterTerm = useDeferredValue(term);
	const shown = unlisted
		? fuzzyFilter(unlisted, filterTerm, (hit) => [hit.name, hit.artistName])
		: undefined;
	// cmdk drops its highlight when the highlighted album leaves the list; fall
	// back to the first one so Enter always adds something visible.
	const [highlighted, setHighlighted] = useState("");
	const highlightedValue = shown?.some((hit) => hit.poolId === highlighted)
		? highlighted
		: (shown?.[0]?.poolId ?? "");

	function pick(hit: PoolHit): void {
		if (term !== "") {
			setTerm("");
			setHighlighted("");
		} else {
			// Unfiltered: stay where you were, on the album that slides up.
			const index = shown?.findIndex((h) => h.poolId === hit.poolId) ?? -1;
			const next = shown?.[index + 1] ?? shown?.[index - 1];
			setHighlighted(next?.poolId ?? "");
		}
		void onAdd(hit);
	}

	return (
		<Command
			shouldFilter={false}
			value={highlightedValue}
			onValueChange={setHighlighted}
			loop
			className="min-h-0 flex-1 rounded-lg border bg-card shadow-xs"
			onKeyDown={(e) => {
				if (e.key === "Escape") {
					e.preventDefault();
					if (term !== "") setTerm("");
					else inputRef.current?.blur();
				} else if (e.key === "Enter" && term !== filterTerm) {
					// The list still shows an older filter. cmdk skips its own Enter
					// handling when default is prevented.
					e.preventDefault();
				}
			}}
		>
			<CommandInput
				ref={inputRef}
				value={term}
				onValueChange={(next) => {
					setTerm(next);
					setHighlighted("");
				}}
				placeholder={`Filter ${year} albums…`}
				aria-label={`Filter the ${year} albums not on the list`}
			/>
			<CommandList className="max-h-none flex-1">
				{shown === undefined ? (
					<div className="p-1">
						<YearListViewSkeleton />
					</div>
				) : (
					<>
						<CommandEmpty>
							{term.trim() === ""
								? `Every ${year} album you've heard is on the list.`
								: `No ${year} album matches.`}
						</CommandEmpty>
						{shown.length > 0 ? (
							<CommandGroup>
								{shown.map((hit) => (
									<CommandItem
										key={hit.poolId}
										value={hit.poolId}
										// Keep focus where it is when an album is clicked.
										onMouseDown={(e) => e.preventDefault()}
										onSelect={() => pick(hit)}
										className="items-baseline gap-3"
									>
										<span className="min-w-0 truncate">{hit.name}</span>
										<span className="min-w-0 shrink truncate text-muted-foreground">
											{hit.artistName}
										</span>
									</CommandItem>
								))}
							</CommandGroup>
						) : null}
					</>
				)}
			</CommandList>
		</Command>
	);
}

function ShortcutHints() {
	return (
		<div className="hidden items-center gap-2 text-muted-foreground text-xs sm:flex">
			<Kbd>/</Kbd>
			<span>Filter</span>
			<span>•</span>
			<Kbd>↵</Kbd>
			<span>Add</span>
			<span>•</span>
			<KbdGroup>
				<Kbd>
					<ArrowUp className="h-3 w-3" />
				</Kbd>
				<Kbd>
					<ArrowDown className="h-3 w-3" />
				</Kbd>
			</KbdGroup>
			<span>Select</span>
			<span>•</span>
			<Kbd>⌥↑↓</Kbd>
			<span>Move</span>
			<Kbd>⇧⌥</Kbd>
			<span>×10</span>
			<span>•</span>
			<Kbd>⌫</Kbd>
			<span>Remove</span>
			<span>•</span>
			<Kbd>Esc</Kbd>
			<span>Clear</span>
		</div>
	);
}

function optimisticIdFor(poolId: Id<"albumYearPool">): EntryId {
	return `optimistic-${poolId}` as EntryId;
}

function isOptimistic(id: EntryId): boolean {
	return id.startsWith("optimistic-");
}

/** Where `add` puts a new row: after one row, else before one, else last. */
function insertIndex(
	entries: Array<{ _id: EntryId }>,
	afterEntryId: EntryId | null,
	beforeEntryId: EntryId | null,
): number {
	if (afterEntryId !== null) {
		const after = entries.findIndex((e) => e._id === afterEntryId);
		return after === -1 ? entries.length : after + 1;
	}
	if (beforeEntryId !== null) {
		const before = entries.findIndex((e) => e._id === beforeEntryId);
		if (before !== -1) return before;
	}
	return entries.length;
}

function YearListViewSkeleton() {
	return (
		<div className="flex flex-col gap-2">
			{Array.from({ length: 6 }, (_, i) => (
				<Skeleton key={i} className="h-6 w-full" />
			))}
		</div>
	);
}
