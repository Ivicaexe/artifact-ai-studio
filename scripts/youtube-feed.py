#!/usr/bin/env python3
"""Build data/youtube-feed.json from the public YouTube RSS feed of the Artifact.AI Studio channel.
No API key needed. Keeps the latest 12 videos. If the feed cannot be read or is empty,
the existing JSON is left untouched (exit 0), so the site never loses its gallery."""
import json, os, sys, urllib.request, xml.etree.ElementTree as ET

CHANNEL_ID = "UCCwAsoJhKXu-YIRNW84CHFw"
FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "youtube-feed.json")
LIMIT = 12
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
      "media": "http://search.yahoo.com/mrss/"}

def main():
    try:
        req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0 (Artifact.AI Studio site feed)"})
        xml = urllib.request.urlopen(req, timeout=30).read()
        root = ET.fromstring(xml)
    except Exception as e:
        print("Feed not readable, keeping existing file:", e)
        return 0
    videos = []
    for entry in root.findall("a:entry", NS):
        vid = entry.findtext("yt:videoId", default="", namespaces=NS).strip()
        if not vid or not all(c.isalnum() or c in "-_" for c in vid):
            continue
        title = (entry.findtext("a:title", default="", namespaces=NS) or "").strip()
        published = (entry.findtext("a:published", default="", namespaces=NS) or "").strip()
        link = entry.find("a:link", NS)
        href = link.get("href", "") if link is not None else ""
        thumb = entry.find("media:group/media:thumbnail", NS)
        thumb_url = thumb.get("url") if thumb is not None else "https://i.ytimg.com/vi/%s/hqdefault.jpg" % vid
        videos.append({
            "videoId": vid,
            "title": title,
            "published": published,
            "thumbnail": thumb_url,
            "short": "/shorts/" in href,
        })
    videos.sort(key=lambda v: v["published"], reverse=True)
    videos = videos[:LIMIT]
    if not videos:
        print("Feed has no videos, keeping existing file.")
        return 0
    data = {"channelId": CHANNEL_ID, "videos": videos}
    new = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    old = None
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            old = f.read()
    if old == new:
        print("No change (%d videos)." % len(videos))
        return 0
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(new)
    print("Updated %s with %d videos." % (OUT, len(videos)))
    return 0

if __name__ == "__main__":
    sys.exit(main())
