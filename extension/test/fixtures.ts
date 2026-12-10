// Element data shaped like what YouTube Music's pages held on 2026-12-10.

export function albumRun(name: string, browseId = "MPREb_1") {
  return {
    text: name,
    navigationEndpoint: {
      browseEndpoint: {
        browseId,
        browseEndpointContextSupportedConfigs: { browseEndpointContextMusicConfig: { pageType: "MUSIC_PAGE_TYPE_ALBUM" } },
      },
    },
  };
}

export function queueData(videoId: string, title: string, artist: string, album: string, length: string) {
  return {
    videoId,
    title: { runs: [{ text: title }] },
    longBylineText: { runs: [{ text: artist }, { text: " • " }, albumRun(album), { text: " • " }, { text: "2016" }] },
    lengthText: { runs: [{ text: length }] },
  };
}

export function listData(videoId: string, flex: object[][]) {
  return {
    playlistItemData: { videoId },
    flexColumns: flex.map((runs) => ({ musicResponsiveListItemFlexColumnRenderer: { text: { runs } } })),
  };
}
