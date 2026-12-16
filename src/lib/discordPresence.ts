/**
 * Keeps the Discord "Listening to" status in step with the player.
 *
 * The main process owns the connection (electron/discord-rpc.ts); this side only reports what is playing:
 * the song when it starts, when it resumes, and when the listener seeks. Pausing or stopping clears the status.
 * Position ticks (about 4 a second) are NOT sent: main extrapolates the time bar itself, and a tick is only
 * reported when it jumps away from where the bar would be (a seek).
 */
import { usePlayer, shownTrack } from "../stores/player";
import { useSettings } from "../stores/settings";
import { afterIntro } from "./introGate";

const SEEK_JUMP_SEC = 3;

export function watchDiscord(): () => void {
  const bridge = window.bytune;
  if (!bridge?.discordConfigure) return () => undefined;
  let stopped = false;
  let unsubs: Array<() => void> = [];

  let key = "";
  let reportedPos = 0;
  let reportedAt = 0;
  let reportedDur = 0;

  const report = (): void => {
    const { enabled } = config();
    if (!enabled) return;
    const p = usePlayer.getState();
    const track = shownTrack(p);
    if (!track || !p.playing || track.localPath) {
      // Nothing is playing (or it is a private file on this computer): no status.
      if (key !== "") {
        key = "";
        reportedDur = 0;
        void bridge.discordSetSong(null).catch(() => undefined);
      }
      return;
    }
    const nextKey = track.id;
    const now = Date.now();
    const expected = reportedPos + (now - reportedAt) / 1000;
    // The song's length makes Discord draw the progress bar. Some tracks arrive without one (0), so fall back to
    // the length the player itself measured, and report again as soon as it becomes known.
    const durationSec = track.duration > 0 ? track.duration : !p.blendInto && p.duration > 0 ? p.duration : 0;
    const durationChanged = Math.abs(durationSec - reportedDur) > 1;
    if (nextKey === key && !durationChanged && Math.abs(p.position - expected) < SEEK_JUMP_SEC) return;
    key = nextKey;
    reportedPos = p.position;
    reportedAt = now;
    reportedDur = durationSec;
    void bridge
      .discordSetSong({
        title: track.title,
        artist: track.artist,
        album: track.album,
        durationSec,
        positionSec: p.position,
        cover: /^https:\/\//i.test(track.thumb) ? track.thumb : undefined,
      })
      .catch(() => undefined);
  };

  const config = (): { enabled: boolean } => ({ enabled: useSettings.getState().discordEnabled });

  const apply = (): void => {
    const c = config();
    key = "";
    void Promise.resolve(bridge.discordConfigure(c))
      .catch(() => undefined)
      .then(() => {
        if (!stopped && c.enabled) report();
      });
  };

  // Connecting to Discord waits for the launch intro to finish.
  void afterIntro().then(() => {
    if (stopped) return;
    apply();
    let last = JSON.stringify(config());
    unsubs.push(
      useSettings.subscribe(() => {
        const now = JSON.stringify(config());
        if (now === last) return;
        last = now;
        apply();
      })
    );
    unsubs.push(usePlayer.subscribe(report));
  });

  return () => {
    stopped = true;
    unsubs.forEach((u) => u());
    unsubs = [];
  };
}
