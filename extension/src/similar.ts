// Addresses of outside pages about songs like a given one. Pure; nothing is requested here.
export type Link = { label: string; title: string; url: string };

// Sites do not know joined names such as "A, B & C", so only the first one is used.
export function firstArtist(artist: string): string {
  return artist.split(/,| & /)[0]!.trim();
}

export function similarLinks(title: string, artist: string): Link[] {
  const name = firstArtist(artist);
  if (title === "" || name === "") {
    return [];
  }
  const spaced = (text: string) => encodeURIComponent(text).replaceAll("%20", "+");
  // A path part of only one or two dots is removed from an address, which would then lead elsewhere.
  const dots = (text: string) => text === "." || text === "..";
  const links = [
    { label: "Artists", title: `Artists like ${name} on Music-Map`, url: `https://www.music-map.com/${spaced(name.toLowerCase())}` },
    { label: "Last.fm", title: `${title} on Last.fm`, url: `https://www.last.fm/music/${spaced(name)}/_/${spaced(title)}` },
    { label: "Search", title: `Search for songs like ${title}`, url: `https://www.google.com/search?q=${spaced(`songs like "${title}" ${name}`)}` },
  ];
  return links.filter((link) => link.label === "Search" || !(dots(name) || (link.label === "Last.fm" && dots(title))));
}
