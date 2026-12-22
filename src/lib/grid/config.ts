// Static wiring for the information grid: which Home Assistant
// entities and public still sources each tile reads. This is the
// one place to change the Row 3 camera split or the motion pulse
// set — tiles render an honest unconfigured state for anything
// listed here that Home Assistant does not actually report.

export interface FrigateTileConfig {
  /** HA camera entity serving the still (via the server proxy). */
  entityId: string;
  /** The camera's name in Frigate itself (event API lookups). */
  frigateName: string;
  /** Frigate person-occupancy sensor for this camera. */
  personEntity: string;
  /** Frigate motion sensor for this camera. */
  motionEntity: string;
}

export interface TrafficTileConfig {
  id: string;
  /** Display name from the source catalogues (dashboards#25). */
  label: string;
  /** Public still URL; the browser loads it directly. */
  url: string;
}

/** Row 3, left half: Frigate cameras (2). */
export const FRIGATE_TILES: FrigateTileConfig[] = [
  {
    entityId: "camera.front_road",
    frigateName: "front_road",
    personEntity: "binary_sensor.front_road_person_occupancy",
    motionEntity: "binary_sensor.front_road_motion",
  },
  {
    entityId: "camera.backyard_deck_camera",
    frigateName: "deck_camera",
    personEntity: "binary_sensor.backyard_deck_camera_person_occupancy",
    motionEntity: "binary_sensor.backyard_deck_camera_motion",
  },
];

/** Row 3, right half: public traffic stills (2). Sources and names
 * from the dashboards#25 camera research. */
export const TRAFFIC_TILES: TrafficTileConfig[] = [
  {
    id: "511-184",
    label: "QEII · Hwy 566",
    url: "https://511.alberta.ca/map/Cctv/184",
  },
  {
    id: "calgary-loc218",
    label: "6 Ave & 10 St SW",
    url: "https://trafficcam.calgary.ca/loc218.jpg",
  },
];

export interface MotionSensorConfig {
  entityId: string;
  label: string;
}

/** Row 1 pulse set: the motion sensors the header strip reports,
 * in display order. Labels are the rooms the sensors watch. */
export const MOTION_SENSORS: MotionSensorConfig[] = [
  { entityId: "binary_sensor.front_porch_front_door_motion", label: "Front Door" },
  { entityId: "binary_sensor.deck_camera_motion", label: "Deck" },
  { entityId: "binary_sensor.garage_garage_cam_motion", label: "Garage" },
  { entityId: "binary_sensor.living_room_habi_motion_detection", label: "Office" },
  { entityId: "binary_sensor.front_road_motion", label: "Front Road" },
];

/** Row 1 phone pill: the companion app's battery sensors. */
export const PHONE_BATTERY_LEVEL_ENTITY = "sensor.pixel_6_pro_battery_level";
export const PHONE_BATTERY_STATE_ENTITY = "sensor.pixel_6_pro_battery_state";

/** Changes within this window reach the browser as one update. */
export const STREAM_COALESCE_MS = 250;
/** How often the live stream proves itself alive to the browser. */
export const STREAM_PING_MS = 15_000;
/** The forecast refreshes when the weather entity changes, and at
 * least this often. */
export const FORECAST_TTL_MS = 30 * 60_000;
/** A forecast that cannot be refreshed is shown for at most this long. */
export const FORECAST_HOLD_MS = 6 * 60 * 60_000;
export const FORECAST_RETRY_MS = 15_000;
/** How often the grid re-reads its data. State changes arrive sooner
 * over the live stream; this covers whatever the stream misses. */
export interface CommunityEventSourceConfig {
  id: string;
  /** Geography label: shown on the Row 4 card and stamped on
   * every event the source contributes, so the card never implies
   * a wider catchment than the feed actually covers. */
  label: string;
  url: string;
  format: "trumba-rss";
}

/** Row 4, right: the community event sources the server-side
 * aggregator (/api/community-events) merges into one feed. Adding
 * a source is one entry here — the card renders the merged feed
 * and does not change. The Calgary entry is the City of Calgary's
 * own calendar, published by Trumba as public RSS (dashboards#25
 * research; no key). */
export const COMMUNITY_EVENT_SOURCES: CommunityEventSourceConfig[] = [
  {
    id: "calgary-trumba",
    label: "Calgary",
    url: "https://www.trumba.com/calendars/map-feeds.rss",
    format: "trumba-rss",
  },
];

/** How often the community events card re-reads the aggregator. */
export const COMMUNITY_EVENTS_POLL_MS = 15 * 60_000;
/** Events the aggregator returns, soonest start first. */
export const COMMUNITY_EVENTS_LIMIT = 12;
/** Events the Row 4 card renders at once. */
export const COMMUNITY_EVENTS_DISPLAY = 4;

/** How often the grid re-reads Home Assistant. */
export const GRID_POLL_MS = 30_000;
/** A Frigate tile's live view refreshes at 1 Hz, so brief events are
 * visible as they happen. Only these tiles do: the traffic stills come
 * from public sources. */
export const FRIGATE_LIVE_MS = 1_000;
/** An event's snapshot is re-read once a minute while it is on show. */
export const FRIGATE_SNAPSHOT_MS = 60_000;
/** A tile holding an event loops this much of the clip's opening. */
export const CLIP_LOOP_SECONDS = 5;
/** How soon a clip that failed is tried again: Frigate may still be
 * writing the recording when the event is first seen. */
export const CLIP_RETRY_MS = 10_000;
/** How soon a slow-cadence still retries after it fails to load. */
export const STILL_RETRY_MS = 10_000;
/** How long a still may load before a faster cadence gives up on it. */
export const STILL_TIMEOUT_MS = 10_000;
/** A held frame this old when a refresh fails is labelled with its
 * time; a younger one is still as good as live. */
export const STILL_HELD_MS = 10_000;
/** The comics embed is remounted hourly: a frame cannot report every
 * failed load, so this bounds how long a dead page stays up. */
export const COMICS_RELOAD_MS = 60 * 60_000;
/** How often a tile re-checks Frigate for a newer person event. */
export const FRIGATE_EVENT_POLL_MS = 30_000;
/** A person event holds the tile for at most three minutes
 * after the event starts; past that the tile is a live still again. */
export const FRIGATE_EVENT_MAX_AGE_MS = 180_000;
/** Calgary stills update about once a minute at the source and
 * the 511 stills are snapshots of a live map feed. */
export const TRAFFIC_STILL_MS = 60_000;
