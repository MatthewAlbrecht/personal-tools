"use client";

import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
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
import { useDebouncedState } from "~/lib/hooks/use-debounced-state";
import { useHeldWhileLoading } from "~/lib/hooks/use-held-while-loading";
import { cn } from "~/lib/utils";
import { insertPosition } from "~/lib/year-list-order";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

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
	const [selectedId, setSelectedId] = useState<EntryId | null>(null);
	const selectedRowRef = useRef<HTMLButtonElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	// Albums being added, so the optimistic row can show their names before
	// the server answers.
	const pendingRef = useRef(new Map<string, PoolHit>());

	const entries = data?.entries ?? [];
	const selectedIndex = entries.findIndex((e) => e._id === selectedId);

	const add = useMutation(api.yearList.add).withOptimisticUpdate(
		(store, args) => {
			const current = store.getQuery(api.yearList.list, {
				userId: args.userId,
				year: args.year,
			});
			if (!current) return;
			const afterIndex =
				args.afterEntryId === null
					? -1
					: current.entries.findIndex((e) => e._id === args.afterEntryId);
			const index = afterIndex === -1 ? current.entries.length : afterIndex + 1;
			const { position, renumber } = insertPosition(
				current.entries.map((e) => e.position),
				index,
			);
			const entries = current.entries.map((e, i) =>
				renumber ? { ...e, position: renumber[i] ?? e.position } : e,
			);
			const pending = pendingRef.current.get(args.poolId);
			if (!pending) return;
			entries.splice(index, 0, {
				_id: `optimistic-${args.poolId}` as EntryId,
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

	async function handleAdd(hit: PoolHit): Promise<void> {
		pendingRef.current.set(hit.poolId, hit);
		const afterEntryId =
			selectedId && !selectedId.startsWith("optimistic-") ? selectedId : null;
		const optimisticId = `optimistic-${hit.poolId}` as EntryId;
		setSelectedId(optimisticId);
		try {
			const entryId = await add({
				userId,
				year,
				poolId: hit.poolId,
				afterEntryId,
			});
			// Keep any row picked while the add was in flight.
			setSelectedId((prev) => (prev === optimisticId ? entryId : prev));
		} catch (error) {
			setSelectedId((prev) => (prev === optimisticId ? afterEntryId : prev));
			toast.error(
				error instanceof Error ? error.message : "Couldn't add that album",
			);
		} finally {
			pendingRef.current.delete(hit.poolId);
		}
	}

	// Window keyboard: row selection and `/` to the add box (Rankings board style).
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
				if (e.altKey || e.metaKey || e.ctrlKey || entries.length === 0) return;
				e.preventDefault();
				const next =
					selectedIndex === -1
						? e.key === "ArrowDown"
							? 0
							: entries.length - 1
						: Math.min(
								Math.max(selectedIndex + (e.key === "ArrowUp" ? -1 : 1), 0),
								entries.length - 1,
							);
				setSelectedId(entries[next]?._id ?? null);
				return;
			}
			if (e.key === "Escape") setSelectedId(null);
		}
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [entries, selectedIndex]);

	// Keep the selected row on screen (DOM scroll position).
	useEffect(() => {
		if (selectedIndex === -1) return;
		selectedRowRef.current?.scrollIntoView({ block: "nearest" });
	}, [selectedIndex]);

	return (
		<div className="mx-auto w-full max-w-2xl">
			<header className="flex items-baseline justify-between gap-4 pb-4">
				<div className="flex items-baseline gap-3">
					<h1 className="font-[family-name:var(--font-display)] font-medium text-2xl tracking-tight">
						{year} list
					</h1>
					{data ? (
						<span className="text-muted-foreground text-xs tabular-nums">
							{data.entries.length} ranked · {data.poolCount} in pool
						</span>
					) : null}
				</div>
				<ShortcutHints />
			</header>

			<AddBox
				userId={userId}
				year={year}
				inputRef={inputRef}
				listedAlbumIds={new Set(entries.map((e) => e.albumId))}
				onAdd={handleAdd}
			/>

			<div className="mt-4">
				{data === undefined ? (
					<YearListViewSkeleton />
				) : entries.length === 0 ? (
					<p className="py-10 text-center text-muted-foreground text-sm">
						Search above to add your first {year} album.
					</p>
				) : (
					<ol aria-label={`${year} list`} className="flex flex-col">
						{entries.map((entry, index) => {
							const isSelected = entry._id === selectedId;
							return (
								<li key={entry._id}>
									<Button
										ref={isSelected ? selectedRowRef : undefined}
										variant="ghost"
										tabIndex={-1}
										aria-pressed={isSelected}
										onClick={() => setSelectedId(entry._id)}
										className={cn(
											"h-auto w-full scroll-my-24 justify-start gap-3 px-2 py-1.5 font-normal",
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
								</li>
							);
						})}
					</ol>
				)}
			</div>
		</div>
	);
}

function AddBox({
	userId,
	year,
	inputRef,
	listedAlbumIds,
	onAdd,
}: {
	userId: string;
	year: number;
	inputRef: React.RefObject<HTMLInputElement | null>;
	listedAlbumIds: Set<string>;
	onAdd: (hit: PoolHit) => Promise<void>;
}) {
	const [term, debouncedTerm, setTerm] = useDebouncedState("", 120);
	const [isOpen, setIsOpen] = useState(false);
	// An empty box asks for suggestions right away; typing waits for the pause.
	const queryTerm = term.trim() === "" ? "" : debouncedTerm;
	const results = useQuery(
		api.yearList.searchPool,
		isOpen ? { userId, year, term: queryTerm } : "skip",
	);
	// Held results can be a moment old: never offer an album already listed.
	const shown = useHeldWhileLoading(results, `${userId}:${year}`)?.filter(
		(hit) => !listedAlbumIds.has(hit.albumId),
	);
	// cmdk drops its highlight when the highlighted result goes away; fall back
	// to the first result so Enter always adds something visible.
	const [highlighted, setHighlighted] = useState("");
	const highlightedValue = shown?.some((hit) => hit.poolId === highlighted)
		? highlighted
		: (shown?.[0]?.poolId ?? "");
	const isSuggesting = queryTerm.trim() === "";

	return (
		<Command
			shouldFilter={false}
			value={highlightedValue}
			onValueChange={setHighlighted}
			loop
			className="rounded-lg border bg-card shadow-xs"
			onKeyDown={(e) => {
				if (e.key === "Escape") {
					e.preventDefault();
					setTerm("");
					inputRef.current?.blur();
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
				onFocus={() => setIsOpen(true)}
				onBlur={() => setIsOpen(false)}
				placeholder={`Add a ${year} album…`}
				aria-label={`Search the ${year} pool`}
			/>
			{isOpen && shown ? (
				<CommandList>
					<CommandEmpty>
						{isSuggesting
							? `Every ${year} album you've heard is on the list.`
							: `No ${year} album in the pool matches.`}
					</CommandEmpty>
					{shown.length > 0 ? (
						<CommandGroup heading={isSuggesting ? "Heard lately" : "Matches"}>
							{shown.map((hit) => (
								<CommandItem
									key={hit.poolId}
									value={hit.poolId}
									// Keep focus in the box when a result is clicked.
									onMouseDown={(e) => e.preventDefault()}
									onSelect={() => {
										setTerm("");
										void onAdd(hit);
									}}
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
				</CommandList>
			) : null}
		</Command>
	);
}

function ShortcutHints() {
	return (
		<div className="hidden items-center gap-2 text-muted-foreground text-xs sm:flex">
			<Kbd>/</Kbd>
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
			<Kbd>Esc</Kbd>
			<span>Clear</span>
		</div>
	);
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
