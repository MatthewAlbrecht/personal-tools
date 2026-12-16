"use client";

import type * as React from "react";
import { Button } from "~/components/ui/button";
import type { LineupArtist } from "~/lib/lineup-wheel/lineup";
import { finishZoomScale, sliceColorIndex } from "~/lib/lineup-wheel/wheel";
import { cn } from "~/lib/utils";

// Deliberate fixed palette, like a printed game wheel: it reads the same in
// light and dark mode, and the dark slice text stays legible on every color.
const SLICE_COLORS = ["#3b82f6", "#22c55e", "#facc15", "#c084fc"];
const SLICE_TEXT = "#111827";

const RADIUS = 480;
const HUB_RADIUS = 72;
const TEXT_END = 450;

// The spin's rotation lasts 7s on a strong ease-out, so the last few slices
// pass the pointer in roughly the final 1.5s. Zoom in just before that, slowly
// enough to read as a camera move (on-screen motion: ease-in-out)...
const ZOOM_IN_DELAY_MS = 4300;
const ZOOM_IN_MS = 1100;
// ...and hold on the landing a beat before the winner dialog covers it.
const LANDING_HOLD_MS = 600;

export function SpinWheel({
	artists,
	rotation,
	spinning,
	onSpin,
	onSpinEnd,
	holdZoom,
	buttonId,
}: {
	artists: LineupArtist[];
	rotation: number;
	spinning: boolean;
	onSpin: () => void;
	onSpinEnd: () => void;
	/** Stay zoomed in after the spin, while its winner is showing. */
	holdZoom: boolean;
	buttonId?: string;
}): React.ReactElement {
	const sliceAngle = 360 / Math.max(artists.length, 1);
	const { fontSize, maxChars } = sliceLabelLayout(sliceAngle);
	const zoomScale = finishZoomScale(artists.length);
	const zoomed = (spinning || holdZoom) && zoomScale > 1;

	// A cancelled transition (e.g. Reduce Motion switched on mid-spin) snaps the
	// wheel to its stop, so it finishes the spin just like a normal end.
	function handleTransitionEnd(event: React.TransitionEvent<SVGGElement>) {
		if (
			event.target === event.currentTarget &&
			event.propertyName === "transform"
		) {
			setTimeout(onSpinEnd, LANDING_HOLD_MS);
		}
	}

	return (
		<div className="relative mx-auto aspect-square w-full max-w-[min(100%,78vh)]">
			<Button
				id={buttonId}
				variant="ghost"
				aria-label={spinning ? "Spinning" : "Spin the wheel"}
				// Stays focusable while spinning so keyboard focus isn't dropped; spin() ignores presses.
				aria-disabled={spinning || undefined}
				disabled={artists.length === 0}
				onClick={onSpin}
				className="size-full rounded-full p-0 hover:bg-transparent disabled:opacity-100 has-[>svg]:p-0 dark:hover:bg-transparent"
			>
				{/* Clips the zoom to the wheel's circle, like a lens over the board. */}
				<span className="block size-full overflow-hidden rounded-full shadow-xl">
					{/* Zooms toward the pointer near the end of a spin. Its own scale, not
				    the rotating group's, so the spin's transition is untouched. Out is
				    quicker than in: the system is responding, not performing. */}
					<span
						style={
							{
								"--zoom": zoomed ? zoomScale : 1,
								"--zoom-delay": `${ZOOM_IN_DELAY_MS}ms`,
								"--zoom-in": `${ZOOM_IN_MS}ms`,
							} as React.CSSProperties
						}
						className={cn(
							"block size-full origin-[98%_50%] scale-(--zoom) transition-transform motion-reduce:scale-100",
							zoomed
								? "delay-(--zoom-delay) duration-(--zoom-in) ease-[cubic-bezier(0.77,0,0.175,1)]"
								: "duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
						)}
					>
						<svg
							viewBox="-500 -500 1000 1000"
							className="size-full"
							role="img"
							aria-label={`Wheel with ${artists.length} artists`}
						>
							<g
								onTransitionEnd={handleTransitionEnd}
								onTransitionCancel={handleTransitionEnd}
								style={{ transform: `rotate(${rotation}deg)` }}
								className="transition-transform duration-[7000ms] ease-[cubic-bezier(0.215,0.61,0.355,1)] motion-reduce:transition-none"
							>
								{artists.length === 0 ? (
									<circle r={RADIUS} className="fill-muted" />
								) : artists.length === 1 ? (
									<circle r={RADIUS} fill={SLICE_COLORS[0]} />
								) : (
									artists.map((artist, index) => (
										<path
											key={artist.name}
											d={slicePath(
												index * sliceAngle,
												(index + 1) * sliceAngle,
											)}
											fill={
												SLICE_COLORS[
													sliceColorIndex(
														index,
														artists.length,
														SLICE_COLORS.length,
													)
												]
											}
										/>
									))
								)}
								{artists.map((artist, index) => {
									const text = fitLabel(artist.label ?? artist.name, maxChars);
									return (
										<text
											key={artist.name}
											transform={`rotate(${(index + 0.5) * sliceAngle})`}
											x={TEXT_END}
											y={0}
											textAnchor="end"
											dominantBaseline="central"
											fill={SLICE_TEXT}
											fontSize={fontSize}
											className="select-none font-sans font-semibold"
										>
											{text}
										</text>
									);
								})}
							</g>
							<circle
								r={RADIUS}
								fill="none"
								strokeWidth={8}
								className="stroke-background"
							/>
							<circle r={HUB_RADIUS} className="fill-background" />
							<text
								textAnchor="middle"
								dominantBaseline="central"
								fontSize={artists.length === 0 ? 30 : 40}
								className="select-none fill-foreground font-sans font-semibold"
							>
								{artists.length === 0 ? "Empty" : spinning ? "…" : "Spin"}
							</text>
							{/* Pointer at 3 o'clock, pointing into the wheel */}
							<path
								d="M 446 0 L 496 -26 L 496 26 Z"
								className="fill-foreground stroke-background"
								strokeWidth={6}
								strokeLinejoin="round"
							/>
						</svg>
					</span>
				</span>
			</Button>
			<p
				className={cn(
					"-bottom-7 pointer-events-none absolute inset-x-0 text-center text-muted-foreground text-sm transition-opacity",
					spinning && "opacity-0",
				)}
			>
				{artists.length === 0
					? "Put everyone back to spin again"
					: "Click the wheel or press Ctrl/⌘+Enter"}
			</p>
			<output className="sr-only">{spinning ? "Spinning" : ""}</output>
		</div>
	);
}

function slicePath(startDeg: number, endDeg: number): string {
	const [x0, y0] = pointOnCircle(startDeg);
	const [x1, y1] = pointOnCircle(endDeg);
	const largeArc = endDeg - startDeg > 180 ? 1 : 0;
	return `M 0 0 L ${x0} ${y0} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${x1} ${y1} Z`;
}

function pointOnCircle(deg: number): [number, number] {
	const rad = (deg * Math.PI) / 180;
	return [RADIUS * Math.cos(rad), RADIUS * Math.sin(rad)];
}

/**
 * One text size for every slice: the largest that fits the slice's width near
 * the rim. Labels run from the rim toward the hub and the slice narrows as they
 * go, so a label is cut off where the slice gets too narrow for the text.
 */
function sliceLabelLayout(sliceAngle: number): {
	fontSize: number;
	maxChars: number;
} {
	const CHAR_WIDTH = 0.6; // glyph width in ems, with room for wide capitals
	const widthPerRadius = (2 * Math.PI * sliceAngle) / 360;
	const fontSize = Math.min(56, 0.62 * widthPerRadius * (TEXT_END - 40));
	// Closest to the hub a glyph can sit before the slice is narrower than the text.
	const innerLimit = Math.max(
		HUB_RADIUS + 24,
		(0.75 * fontSize) / widthPerRadius,
	);
	const maxChars = Math.floor(
		(TEXT_END - innerLimit) / (CHAR_WIDTH * fontSize),
	);
	return { fontSize, maxChars };
}

function fitLabel(text: string, maxChars: number): string {
	return text.length <= maxChars
		? text
		: `${text.slice(0, Math.max(maxChars - 1, 1)).trimEnd()}…`;
}
