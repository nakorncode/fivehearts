"""Read release lists from the public YouTube Music catalog (no login, standard library only).

Usage:
  python ytm_releases.py artists "<name>" ...    find artist channel ids by name
  python ytm_releases.py releases <channelId> ... list albums, EPs and singles of those channels
  python ytm_releases.py albums "<query>" ...    search for releases by title
  python ytm_releases.py tracks <MPREb id> ...   list the track titles of a release

The endpoint is internal to YouTube Music and may change; when it fails, fall back to web search.
"""

import json
import sys
import urllib.request

ARTIST_FILTER = "EgWKAQIgAWoKEAkQChAFEAMQBA%3D%3D"
ALBUM_FILTER = "EgWKAQIYAWoKEAkQChAFEAMQBA%3D%3D"


def call(endpoint, body):
    body["context"] = {
        "client": {"clientName": "WEB_REMIX", "clientVersion": "1.20261201.01.00", "hl": "en", "gl": "JP"}
    }
    request = urllib.request.Request(
        f"https://music.youtube.com/youtubei/v1/{endpoint}?prettyPrint=false",
        json.dumps(body).encode(),
        {"Content-Type": "application/json", "User-Agent": "Mozilla/5.0", "Origin": "https://music.youtube.com"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def walk(node, key):
    if isinstance(node, dict):
        for name, value in node.items():
            if name == key:
                yield value
            yield from walk(value, key)
    elif isinstance(node, list):
        for value in node:
            yield from walk(value, key)


def text(node):
    return "".join(run["text"] for run in (node or {}).get("runs", []))


def search(query, params):
    for item in walk(call("search", {"query": query, "params": params}), "musicResponsiveListItemRenderer"):
        browse_id = item.get("navigationEndpoint", {}).get("browseEndpoint", {}).get("browseId")
        columns = [text(c["musicResponsiveListItemFlexColumnRenderer"]["text"]) for c in item["flexColumns"]]
        if browse_id:
            yield browse_id, columns


def release_cards(node):
    for card in walk(node, "musicTwoRowItemRenderer"):
        browse_id = card.get("navigationEndpoint", {}).get("browseEndpoint", {}).get("browseId", "")
        if browse_id.startswith("MPRE"):
            yield browse_id, text(card.get("title")), text(card.get("subtitle"))


def releases(channel_id):
    found = {}
    for shelf in walk(call("browse", {"browseId": channel_id}), "musicCarouselShelfRenderer"):
        cards = list(release_cards(shelf))
        if not cards:
            continue
        more = list(walk(shelf.get("header", {}), "browseEndpoint"))
        if more:
            page = call("browse", {k: v for k, v in more[0].items() if k in ("browseId", "params")})
            if list(walk(page, "continuationCommand")) or list(walk(page, "nextContinuationData")):
                print(f"WARNING: {channel_id} has more pages than were read", file=sys.stderr)
            cards = list(release_cards(page)) or cards
        for browse_id, title, subtitle in cards:
            found[browse_id] = (title, subtitle)
    return found


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    command, values = sys.argv[1], sys.argv[2:]
    if command == "releases":
        found = {}
        for channel_id in values:
            found.update(releases(channel_id))
        for browse_id, (title, subtitle) in sorted(found.items(), key=lambda item: item[1][1][-4:]):
            print(f"{subtitle} | {title} | https://music.youtube.com/browse/{browse_id}")
        print(f"TOTAL {len(found)}")
        return
    for value in values:
        print(f"## {value}")
        if command == "tracks":
            for item in walk(call("browse", {"browseId": value}), "musicResponsiveListItemRenderer"):
                print(" ", text(item["flexColumns"][0]["musicResponsiveListItemFlexColumnRenderer"]["text"]))
            continue
        params = ARTIST_FILTER if command == "artists" else ALBUM_FILTER
        for browse_id, columns in list(search(value, params))[:6]:
            print(" ", browse_id, " | ".join(columns))


if __name__ == "__main__":
    main()
