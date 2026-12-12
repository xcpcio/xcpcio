// Until a video's metadata is loaded the browser assumes a 2:1 box, so the
// modal would be laid out at the wrong size and then jump. Remember the real
// aspect ratio for the lifetime of the page so a video that has been shown
// before is sized correctly from the start.
const reactionVideoAspectRatioCache = new Map<string, number>();

export function getReactionVideoAspectRatio(url: string): number | undefined {
  return reactionVideoAspectRatioCache.get(url);
}

export function setReactionVideoAspectRatio(url: string, aspectRatio: number): void {
  reactionVideoAspectRatioCache.set(url, aspectRatio);
}
