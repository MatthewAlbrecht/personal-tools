/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as _utils_albumEnrichmentAutoJudge from "../_utils/albumEnrichmentAutoJudge.js";
import type * as _utils_albumEnrichmentJudgeKinds from "../_utils/albumEnrichmentJudgeKinds.js";
import type * as _utils_albumEnrichmentQueue from "../_utils/albumEnrichmentQueue.js";
import type * as _utils_albumEnrichmentSlices from "../_utils/albumEnrichmentSlices.js";
import type * as _utils_albumEnrichmentTrialValidators from "../_utils/albumEnrichmentTrialValidators.js";
import type * as _utils_albumLibraryForLaterMembership from "../_utils/albumLibraryForLaterMembership.js";
import type * as _utils_albumLibraryIndexedList from "../_utils/albumLibraryIndexedList.js";
import type * as _utils_albumLibraryProjection from "../_utils/albumLibraryProjection.js";
import type * as _utils_albumLibraryRows from "../_utils/albumLibraryRows.js";
import type * as _utils_albumListenDenormalized from "../_utils/albumListenDenormalized.js";
import type * as _utils_albumListenEnrichment from "../_utils/albumListenEnrichment.js";
import type * as _utils_albumListenFilters from "../_utils/albumListenFilters.js";
import type * as _utils_albumMatching from "../_utils/albumMatching.js";
import type * as _utils_albumMatchingCore from "../_utils/albumMatchingCore.js";
import type * as _utils_bandcampAlbum from "../_utils/bandcampAlbum.js";
import type * as _utils_bandcampAlbumUrl from "../_utils/bandcampAlbumUrl.js";
import type * as _utils_bandcampReleaseDate from "../_utils/bandcampReleaseDate.js";
import type * as _utils_concertEventDedupe from "../_utils/concertEventDedupe.js";
import type * as _utils_duelElo from "../_utils/duelElo.js";
import type * as _utils_folioCatalogFields from "../_utils/folioCatalogFields.js";
import type * as _utils_forLaterAlbums from "../_utils/forLaterAlbums.js";
import type * as _utils_forLaterAlbumsUi from "../_utils/forLaterAlbumsUi.js";
import type * as _utils_forLaterDurationBuckets from "../_utils/forLaterDurationBuckets.js";
import type * as _utils_forLaterFilterProjection from "../_utils/forLaterFilterProjection.js";
import type * as _utils_forLaterProjectionPredicate from "../_utils/forLaterProjectionPredicate.js";
import type * as _utils_forLaterRecommendations from "../_utils/forLaterRecommendations.js";
import type * as _utils_geniusAlbumLyrics from "../_utils/geniusAlbumLyrics.js";
import type * as _utils_geniusCreditVisibility from "../_utils/geniusCreditVisibility.js";
import type * as _utils_geniusParser from "../_utils/geniusParser.js";
import type * as _utils_geniusSpotifyTrackDurations from "../_utils/geniusSpotifyTrackDurations.js";
import type * as _utils_google_rym_lucky_search from "../_utils/google_rym_lucky_search.js";
import type * as _utils_launchLayout from "../_utils/launchLayout.js";
import type * as _utils_libraryForLaterMigration from "../_utils/libraryForLaterMigration.js";
import type * as _utils_libraryForLaterPredicate from "../_utils/libraryForLaterPredicate.js";
import type * as _utils_libraryForLaterState from "../_utils/libraryForLaterState.js";
import type * as _utils_manualAlbum from "../_utils/manualAlbum.js";
import type * as _utils_musicFunnelRepeats from "../_utils/musicFunnelRepeats.js";
import type * as _utils_playlistLyrics from "../_utils/playlistLyrics.js";
import type * as _utils_rankingOrdinals from "../_utils/rankingOrdinals.js";
import type * as _utils_rankingWeek from "../_utils/rankingWeek.js";
import type * as _utils_rateYourMusicTaxonomy from "../_utils/rateYourMusicTaxonomy.js";
import type * as _utils_robRankingArtistStats from "../_utils/robRankingArtistStats.js";
import type * as _utils_robRankingGenreStats from "../_utils/robRankingGenreStats.js";
import type * as _utils_rymGenreHierarchy from "../_utils/rymGenreHierarchy.js";
import type * as _utils_serverSecret from "../_utils/serverSecret.js";
import type * as _utils_smartPlaylistAddedWindow from "../_utils/smartPlaylistAddedWindow.js";
import type * as _utils_smartPlaylistFilterModel from "../_utils/smartPlaylistFilterModel.js";
import type * as _utils_smartPlaylistGenreMatch from "../_utils/smartPlaylistGenreMatch.js";
import type * as _utils_smartPlaylistValidators from "../_utils/smartPlaylistValidators.js";
import type * as _utils_spotify_album_list from "../_utils/spotify_album_list.js";
import type * as _utils_ticketmasterConcerts from "../_utils/ticketmasterConcerts.js";
import type * as _utils_unmappedRymScrapes from "../_utils/unmappedRymScrapes.js";
import type * as _utils_upsertSpotifyAlbumRecord from "../_utils/upsertSpotifyAlbumRecord.js";
import type * as _utils_zineCoverTextLayout from "../_utils/zineCoverTextLayout.js";
import type * as _utils_zineDrcLogo from "../_utils/zineDrcLogo.js";
import type * as _utils_zineInsideBackLayout from "../_utils/zineInsideBackLayout.js";
import type * as _utils_zineInsideBackSections from "../_utils/zineInsideBackSections.js";
import type * as _utils_zinePageRecommendations from "../_utils/zinePageRecommendations.js";
import type * as _utils_zineQr from "../_utils/zineQr.js";
import type * as albumDuels from "../albumDuels.js";
import type * as albumEnrichment from "../albumEnrichment.js";
import type * as albumEnrichmentTrials from "../albumEnrichmentTrials.js";
import type * as articles from "../articles.js";
import type * as auth from "../auth.js";
import type * as birthdays from "../birthdays.js";
import type * as bookSearch from "../bookSearch.js";
import type * as concertActions from "../concertActions.js";
import type * as concerts from "../concerts.js";
import type * as crons from "../crons.js";
import type * as folioSociety from "../folioSociety.js";
import type * as folioSocietyBackfill from "../folioSocietyBackfill.js";
import type * as folioSocietyCatalog from "../folioSocietyCatalog.js";
import type * as folioSocietyDetails from "../folioSocietyDetails.js";
import type * as folioSocietyImages from "../folioSocietyImages.js";
import type * as folioSocietyReleases from "../folioSocietyReleases.js";
import type * as forLaterAlbums from "../forLaterAlbums.js";
import type * as geniusAlbums from "../geniusAlbums.js";
import type * as geniusCreditLabels from "../geniusCreditLabels.js";
import type * as henry_checks from "../henry/checks.js";
import type * as henry_ledger from "../henry/ledger.js";
import type * as henry_pushDelivery from "../henry/pushDelivery.js";
import type * as henry_pushes from "../henry/pushes.js";
import type * as henry_stars from "../henry/stars.js";
import type * as henry_units from "../henry/units.js";
import type * as home from "../home.js";
import type * as http from "../http.js";
import type * as launch from "../launch.js";
import type * as launchActions from "../launchActions.js";
import type * as lineupWheel from "../lineupWheel.js";
import type * as migrations_backfillAlbumYearPool from "../migrations/backfillAlbumYearPool.js";
import type * as migrations_backfillCategorizedAt from "../migrations/backfillCategorizedAt.js";
import type * as migrations_backfillListenFilterFields from "../migrations/backfillListenFilterFields.js";
import type * as migrations_backfillSpotifyAlbumId from "../migrations/backfillSpotifyAlbumId.js";
import type * as migrations_backfillSpotifyAlbumsSource from "../migrations/backfillSpotifyAlbumsSource.js";
import type * as migrations_backfillUserTracks from "../migrations/backfillUserTracks.js";
import type * as migrations_importMusicFunnelFromProd from "../migrations/importMusicFunnelFromProd.js";
import type * as migrations_initializeRatingHistory from "../migrations/initializeRatingHistory.js";
import type * as migrations_migrateRatingsToThreeTier from "../migrations/migrateRatingsToThreeTier.js";
import type * as migrations_seedAlbumYearPool from "../migrations/seedAlbumYearPool.js";
import type * as model_albumYearPool from "../model/albumYearPool.js";
import type * as model_henry_checks from "../model/henry/checks.js";
import type * as model_henry_ledger from "../model/henry/ledger.js";
import type * as model_henry_pushes from "../model/henry/pushes.js";
import type * as model_henry_sightmap from "../model/henry/sightmap.js";
import type * as model_henry_stars from "../model/henry/stars.js";
import type * as model_henry_units from "../model/henry/units.js";
import type * as model_henry_validators from "../model/henry/validators.js";
import type * as model_lineupWheel from "../model/lineupWheel.js";
import type * as model_webPushDelivery from "../model/webPushDelivery.js";
import type * as model_yearList from "../model/yearList.js";
import type * as model_yugioh_automation from "../model/yugioh/automation.js";
import type * as model_yugioh_captureListingsPage from "../model/yugioh/captureListingsPage.js";
import type * as model_yugioh_costs from "../model/yugioh/costs.js";
import type * as model_yugioh_deals from "../model/yugioh/deals.js";
import type * as model_yugioh_decks from "../model/yugioh/decks.js";
import type * as model_yugioh_exchangeRateSource from "../model/yugioh/exchangeRateSource.js";
import type * as model_yugioh_listings from "../model/yugioh/listings.js";
import type * as model_yugioh_matching from "../model/yugioh/matching.js";
import type * as model_yugioh_pricing from "../model/yugioh/pricing.js";
import type * as model_yugioh_pushes from "../model/yugioh/pushes.js";
import type * as model_yugioh_runDays from "../model/yugioh/runDays.js";
import type * as model_yugioh_searches from "../model/yugioh/searches.js";
import type * as model_yugioh_seed from "../model/yugioh/seed.js";
import type * as model_yugioh_tcgplayer from "../model/yugioh/tcgplayer.js";
import type * as model_yugioh_tcgplayerCapture from "../model/yugioh/tcgplayerCapture.js";
import type * as model_yugioh_tcgplayerPicker from "../model/yugioh/tcgplayerPicker.js";
import type * as model_yugioh_tcgplayerSearch from "../model/yugioh/tcgplayerSearch.js";
import type * as model_yugioh_titleReadRetry from "../model/yugioh/titleReadRetry.js";
import type * as model_yugioh_titleReader from "../model/yugioh/titleReader.js";
import type * as model_yugioh_typesafe from "../model/yugioh/typesafe.js";
import type * as model_yugioh_validators from "../model/yugioh/validators.js";
import type * as model_yugioh_webPushSender from "../model/yugioh/webPushSender.js";
import type * as model_yugioh_whatsNew from "../model/yugioh/whatsNew.js";
import type * as musicFunnel from "../musicFunnel.js";
import type * as playlistLyrics from "../playlistLyrics.js";
import type * as rankingSnapshots from "../rankingSnapshots.js";
import type * as rateYourMusicScrapes from "../rateYourMusicScrapes.js";
import type * as robRankings from "../robRankings.js";
import type * as rooleases from "../rooleases.js";
import type * as rymGenreHierarchy from "../rymGenreHierarchy.js";
import type * as s3Helper from "../s3Helper.js";
import type * as smartPlaylists from "../smartPlaylists.js";
import type * as spotify from "../spotify.js";
import type * as spotifyListenRepair from "../spotifyListenRepair.js";
import type * as spotifyPlayEvents from "../spotifyPlayEvents.js";
import type * as yearList from "../yearList.js";
import type * as yugioh_automation from "../yugioh/automation.js";
import type * as yugioh_deals from "../yugioh/deals.js";
import type * as yugioh_decks from "../yugioh/decks.js";
import type * as yugioh_listings from "../yugioh/listings.js";
import type * as yugioh_pricing from "../yugioh/pricing.js";
import type * as yugioh_pushDelivery from "../yugioh/pushDelivery.js";
import type * as yugioh_pushes from "../yugioh/pushes.js";
import type * as yugioh_searches from "../yugioh/searches.js";
import type * as yugioh_seed from "../yugioh/seed.js";
import type * as yugioh_tcgplayer from "../yugioh/tcgplayer.js";
import type * as yugioh_titleReadRetry from "../yugioh/titleReadRetry.js";
import type * as yugioh_titleReading from "../yugioh/titleReading.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "_utils/albumEnrichmentAutoJudge": typeof _utils_albumEnrichmentAutoJudge;
  "_utils/albumEnrichmentJudgeKinds": typeof _utils_albumEnrichmentJudgeKinds;
  "_utils/albumEnrichmentQueue": typeof _utils_albumEnrichmentQueue;
  "_utils/albumEnrichmentSlices": typeof _utils_albumEnrichmentSlices;
  "_utils/albumEnrichmentTrialValidators": typeof _utils_albumEnrichmentTrialValidators;
  "_utils/albumLibraryForLaterMembership": typeof _utils_albumLibraryForLaterMembership;
  "_utils/albumLibraryIndexedList": typeof _utils_albumLibraryIndexedList;
  "_utils/albumLibraryProjection": typeof _utils_albumLibraryProjection;
  "_utils/albumLibraryRows": typeof _utils_albumLibraryRows;
  "_utils/albumListenDenormalized": typeof _utils_albumListenDenormalized;
  "_utils/albumListenEnrichment": typeof _utils_albumListenEnrichment;
  "_utils/albumListenFilters": typeof _utils_albumListenFilters;
  "_utils/albumMatching": typeof _utils_albumMatching;
  "_utils/albumMatchingCore": typeof _utils_albumMatchingCore;
  "_utils/bandcampAlbum": typeof _utils_bandcampAlbum;
  "_utils/bandcampAlbumUrl": typeof _utils_bandcampAlbumUrl;
  "_utils/bandcampReleaseDate": typeof _utils_bandcampReleaseDate;
  "_utils/concertEventDedupe": typeof _utils_concertEventDedupe;
  "_utils/duelElo": typeof _utils_duelElo;
  "_utils/folioCatalogFields": typeof _utils_folioCatalogFields;
  "_utils/forLaterAlbums": typeof _utils_forLaterAlbums;
  "_utils/forLaterAlbumsUi": typeof _utils_forLaterAlbumsUi;
  "_utils/forLaterDurationBuckets": typeof _utils_forLaterDurationBuckets;
  "_utils/forLaterFilterProjection": typeof _utils_forLaterFilterProjection;
  "_utils/forLaterProjectionPredicate": typeof _utils_forLaterProjectionPredicate;
  "_utils/forLaterRecommendations": typeof _utils_forLaterRecommendations;
  "_utils/geniusAlbumLyrics": typeof _utils_geniusAlbumLyrics;
  "_utils/geniusCreditVisibility": typeof _utils_geniusCreditVisibility;
  "_utils/geniusParser": typeof _utils_geniusParser;
  "_utils/geniusSpotifyTrackDurations": typeof _utils_geniusSpotifyTrackDurations;
  "_utils/google_rym_lucky_search": typeof _utils_google_rym_lucky_search;
  "_utils/launchLayout": typeof _utils_launchLayout;
  "_utils/libraryForLaterMigration": typeof _utils_libraryForLaterMigration;
  "_utils/libraryForLaterPredicate": typeof _utils_libraryForLaterPredicate;
  "_utils/libraryForLaterState": typeof _utils_libraryForLaterState;
  "_utils/manualAlbum": typeof _utils_manualAlbum;
  "_utils/musicFunnelRepeats": typeof _utils_musicFunnelRepeats;
  "_utils/playlistLyrics": typeof _utils_playlistLyrics;
  "_utils/rankingOrdinals": typeof _utils_rankingOrdinals;
  "_utils/rankingWeek": typeof _utils_rankingWeek;
  "_utils/rateYourMusicTaxonomy": typeof _utils_rateYourMusicTaxonomy;
  "_utils/robRankingArtistStats": typeof _utils_robRankingArtistStats;
  "_utils/robRankingGenreStats": typeof _utils_robRankingGenreStats;
  "_utils/rymGenreHierarchy": typeof _utils_rymGenreHierarchy;
  "_utils/serverSecret": typeof _utils_serverSecret;
  "_utils/smartPlaylistAddedWindow": typeof _utils_smartPlaylistAddedWindow;
  "_utils/smartPlaylistFilterModel": typeof _utils_smartPlaylistFilterModel;
  "_utils/smartPlaylistGenreMatch": typeof _utils_smartPlaylistGenreMatch;
  "_utils/smartPlaylistValidators": typeof _utils_smartPlaylistValidators;
  "_utils/spotify_album_list": typeof _utils_spotify_album_list;
  "_utils/ticketmasterConcerts": typeof _utils_ticketmasterConcerts;
  "_utils/unmappedRymScrapes": typeof _utils_unmappedRymScrapes;
  "_utils/upsertSpotifyAlbumRecord": typeof _utils_upsertSpotifyAlbumRecord;
  "_utils/zineCoverTextLayout": typeof _utils_zineCoverTextLayout;
  "_utils/zineDrcLogo": typeof _utils_zineDrcLogo;
  "_utils/zineInsideBackLayout": typeof _utils_zineInsideBackLayout;
  "_utils/zineInsideBackSections": typeof _utils_zineInsideBackSections;
  "_utils/zinePageRecommendations": typeof _utils_zinePageRecommendations;
  "_utils/zineQr": typeof _utils_zineQr;
  albumDuels: typeof albumDuels;
  albumEnrichment: typeof albumEnrichment;
  albumEnrichmentTrials: typeof albumEnrichmentTrials;
  articles: typeof articles;
  auth: typeof auth;
  birthdays: typeof birthdays;
  bookSearch: typeof bookSearch;
  concertActions: typeof concertActions;
  concerts: typeof concerts;
  crons: typeof crons;
  folioSociety: typeof folioSociety;
  folioSocietyBackfill: typeof folioSocietyBackfill;
  folioSocietyCatalog: typeof folioSocietyCatalog;
  folioSocietyDetails: typeof folioSocietyDetails;
  folioSocietyImages: typeof folioSocietyImages;
  folioSocietyReleases: typeof folioSocietyReleases;
  forLaterAlbums: typeof forLaterAlbums;
  geniusAlbums: typeof geniusAlbums;
  geniusCreditLabels: typeof geniusCreditLabels;
  "henry/checks": typeof henry_checks;
  "henry/ledger": typeof henry_ledger;
  "henry/pushDelivery": typeof henry_pushDelivery;
  "henry/pushes": typeof henry_pushes;
  "henry/stars": typeof henry_stars;
  "henry/units": typeof henry_units;
  home: typeof home;
  http: typeof http;
  launch: typeof launch;
  launchActions: typeof launchActions;
  lineupWheel: typeof lineupWheel;
  "migrations/backfillAlbumYearPool": typeof migrations_backfillAlbumYearPool;
  "migrations/backfillCategorizedAt": typeof migrations_backfillCategorizedAt;
  "migrations/backfillListenFilterFields": typeof migrations_backfillListenFilterFields;
  "migrations/backfillSpotifyAlbumId": typeof migrations_backfillSpotifyAlbumId;
  "migrations/backfillSpotifyAlbumsSource": typeof migrations_backfillSpotifyAlbumsSource;
  "migrations/backfillUserTracks": typeof migrations_backfillUserTracks;
  "migrations/importMusicFunnelFromProd": typeof migrations_importMusicFunnelFromProd;
  "migrations/initializeRatingHistory": typeof migrations_initializeRatingHistory;
  "migrations/migrateRatingsToThreeTier": typeof migrations_migrateRatingsToThreeTier;
  "migrations/seedAlbumYearPool": typeof migrations_seedAlbumYearPool;
  "model/albumYearPool": typeof model_albumYearPool;
  "model/henry/checks": typeof model_henry_checks;
  "model/henry/ledger": typeof model_henry_ledger;
  "model/henry/pushes": typeof model_henry_pushes;
  "model/henry/sightmap": typeof model_henry_sightmap;
  "model/henry/stars": typeof model_henry_stars;
  "model/henry/units": typeof model_henry_units;
  "model/henry/validators": typeof model_henry_validators;
  "model/lineupWheel": typeof model_lineupWheel;
  "model/webPushDelivery": typeof model_webPushDelivery;
  "model/yearList": typeof model_yearList;
  "model/yugioh/automation": typeof model_yugioh_automation;
  "model/yugioh/captureListingsPage": typeof model_yugioh_captureListingsPage;
  "model/yugioh/costs": typeof model_yugioh_costs;
  "model/yugioh/deals": typeof model_yugioh_deals;
  "model/yugioh/decks": typeof model_yugioh_decks;
  "model/yugioh/exchangeRateSource": typeof model_yugioh_exchangeRateSource;
  "model/yugioh/listings": typeof model_yugioh_listings;
  "model/yugioh/matching": typeof model_yugioh_matching;
  "model/yugioh/pricing": typeof model_yugioh_pricing;
  "model/yugioh/pushes": typeof model_yugioh_pushes;
  "model/yugioh/runDays": typeof model_yugioh_runDays;
  "model/yugioh/searches": typeof model_yugioh_searches;
  "model/yugioh/seed": typeof model_yugioh_seed;
  "model/yugioh/tcgplayer": typeof model_yugioh_tcgplayer;
  "model/yugioh/tcgplayerCapture": typeof model_yugioh_tcgplayerCapture;
  "model/yugioh/tcgplayerPicker": typeof model_yugioh_tcgplayerPicker;
  "model/yugioh/tcgplayerSearch": typeof model_yugioh_tcgplayerSearch;
  "model/yugioh/titleReadRetry": typeof model_yugioh_titleReadRetry;
  "model/yugioh/titleReader": typeof model_yugioh_titleReader;
  "model/yugioh/typesafe": typeof model_yugioh_typesafe;
  "model/yugioh/validators": typeof model_yugioh_validators;
  "model/yugioh/webPushSender": typeof model_yugioh_webPushSender;
  "model/yugioh/whatsNew": typeof model_yugioh_whatsNew;
  musicFunnel: typeof musicFunnel;
  playlistLyrics: typeof playlistLyrics;
  rankingSnapshots: typeof rankingSnapshots;
  rateYourMusicScrapes: typeof rateYourMusicScrapes;
  robRankings: typeof robRankings;
  rooleases: typeof rooleases;
  rymGenreHierarchy: typeof rymGenreHierarchy;
  s3Helper: typeof s3Helper;
  smartPlaylists: typeof smartPlaylists;
  spotify: typeof spotify;
  spotifyListenRepair: typeof spotifyListenRepair;
  spotifyPlayEvents: typeof spotifyPlayEvents;
  yearList: typeof yearList;
  "yugioh/automation": typeof yugioh_automation;
  "yugioh/deals": typeof yugioh_deals;
  "yugioh/decks": typeof yugioh_decks;
  "yugioh/listings": typeof yugioh_listings;
  "yugioh/pricing": typeof yugioh_pricing;
  "yugioh/pushDelivery": typeof yugioh_pushDelivery;
  "yugioh/pushes": typeof yugioh_pushes;
  "yugioh/searches": typeof yugioh_searches;
  "yugioh/seed": typeof yugioh_seed;
  "yugioh/tcgplayer": typeof yugioh_tcgplayer;
  "yugioh/titleReadRetry": typeof yugioh_titleReadRetry;
  "yugioh/titleReading": typeof yugioh_titleReading;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
