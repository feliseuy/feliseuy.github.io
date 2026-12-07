import { useEffect, useState } from "react";

// Behold.so JSON feed for the @felisasketches Instagram account.
// The feed URL is public (it's fetched by every visitor's browser), so it can live in code.
// VITE_INSTAGRAM_FEED_URL can override it, e.g. for testing with a mock feed.
const FEED_URL =
  import.meta.env.VITE_INSTAGRAM_FEED_URL ||
  "https://feeds.behold.so/L0WFtpq9hYImhHxyDGkO";

const PROFILE_URL = "https://www.instagram.com/felisasketches";

// Behold v2 returns { posts: [...] }; older feeds return a bare array.
function getPosts(data) {
  const posts = Array.isArray(data) ? data : data?.posts;
  return Array.isArray(posts) ? posts : [];
}

// Pick an image URL for a post, preferring Behold's resized webp versions.
// Video posts use the thumbnail so we always show a still image.
function imageFor(post) {
  const sizes = post.sizes || post.children?.[0]?.sizes;
  return (
    sizes?.medium?.mediaUrl ||
    sizes?.large?.mediaUrl ||
    (post.mediaType === "VIDEO" ? post.thumbnailUrl : post.mediaUrl) ||
    post.thumbnailUrl ||
    null
  );
}

export default function RandomSketch() {
  const [posts, setPosts] = useState([]);
  const [post, setPost] = useState(null);
  const [failed, setFailed] = useState(false);

  // Pick a random post, never the one already showing (when there's a choice).
  function pickAnother(list = posts, current = post) {
    const others = list.length > 1 ? list.filter((p) => p !== current) : list;
    if (others.length === 0) return;
    setPost(others[Math.floor(Math.random() * others.length)]);
  }

  useEffect(() => {
    if (!FEED_URL) return;
    let cancelled = false;

    fetch(FEED_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Feed returned ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const usable = getPosts(data).filter(imageFor);
        if (cancelled) return;
        if (usable.length === 0) return setFailed(true);
        setPosts(usable);
        setPost(usable[Math.floor(Math.random() * usable.length)]);
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
    };
  }, []);

  // No feed configured, feed down, or image broken: show nothing extra.
  if (!FEED_URL || failed || !post) return null;

  const caption = post.prunedCaption || post.caption || "";

  return (
    <figure className="mt-10 mx-auto max-w-xs sm:max-w-sm">
      <h2 className="mb-4">A random sketch ✏️</h2>
      {posts.length > 1 && (
        <button
          type="button"
          onClick={() => pickAnother()}
          className="mb-4 rounded-full! bg-pink-200! hover:bg-pink-300! text-gray-800 font-semibold! px-5! py-2! shadow transition-colors"
        >
          🎲 Show me another sketch
        </button>
      )}
      <a
        href={post.permalink || PROFILE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-2xl overflow-hidden shadow-lg bg-white/60 p-2 transition-transform duration-300 hover:scale-105 hover:animate-wiggle"
      >
        <img
          src={imageFor(post)}
          alt={caption ? caption.slice(0, 120) : "A sketch by Felise"}
          className="w-full h-auto rounded-xl"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </a>
      <figcaption className="text-sm text-gray-500 mt-3">
        From{" "}
        <a
          href={PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-pink-400 hover:underline"
        >
          @felisasketches
        </a>{" "}
      </figcaption>
    </figure>
  );
}
