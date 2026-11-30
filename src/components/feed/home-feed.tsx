"use client";

import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Heart,
  ImagePlus,
  MessageCircle,
  Play,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

type FeedComment = {
  author: string;
  id: string;
  text: string;
};

type FeedPost = {
  author: string;
  authorId?: string;
  category: string;
  comments: FeedComment[];
  createdAt: string;
  handle: string;
  id: string;
  liked: boolean;
  likes: number;
  media: "design" | "video" | null;
  mediaUrl?: string | null;
  mediaType?: "image" | "video" | null;
  reviewState: "pending" | "approved" | "verified-sample";
  text: string;
  title: string;
};

type FeedAccount = {
  handle: string;
  id: string | null;
  initials: string;
  name: string;
};

const demoAccount: FeedAccount = {
  handle: "@alex.rivera",
  id: null,
  initials: "AR",
  name: "Alex Rivera",
};

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "ME";
}

const categories = ["All progress", "Technology", "Programming", "Science", "Mathematics", "Education", "Business", "Personal Development", "Study Tips"];

const initialPosts: FeedPost[] = [
  {
    id: "mika-wireframes",
    author: "Mika Santos",
    handle: "@mika.builds",
    createdAt: "2 hours ago",
    category: "UI/UX",
    title: "Finished the first wireframe for my portfolio project",
    text: "I started with the messy version instead of trying to make every screen perfect. Mapping the empty states first made the next steps much clearer.",
    likes: 24,
    liked: false,
    comments: [
      {
        id: "mika-comment-1",
        author: "Jules",
        text: "Starting with the empty states is such a useful reminder.",
      },
    ],
    media: "design",
    reviewState: "verified-sample",
  },
  {
    id: "bea-workout",
    author: "Bea Cruz",
    handle: "@bea.moves",
    createdAt: "4 hours ago",
    category: "Fitness",
    title: "Showing up for a short workout still counts",
    text: "I only had twenty minutes today, so I kept the plan simple. The win was keeping the promise I made to myself.",
    likes: 18,
    liked: false,
    comments: [],
    media: null,
    reviewState: "pending",
  },
  {
    id: "luis-learning",
    author: "Luis Reyes",
    handle: "@luis.codes",
    createdAt: "Yesterday",
    category: "Coding",
    title: "A small JavaScript lesson from today",
    text: "I finally understand why my array update was changing the original value. Writing out each step helped more than watching another tutorial.",
    likes: 31,
    liked: false,
    comments: [],
    media: "video",
    reviewState: "verified-sample",
  },
  {
    id: "ana-research-notes",
    author: "Ana Dizon",
    handle: "@ana.designs",
    createdAt: "Yesterday",
    category: "UI/UX",
    title: "Made my research notes easier to scan",
    text: "I grouped interview takeaways by theme instead of by participant. The patterns became much clearer once I stopped treating every note as a separate task.",
    likes: 42,
    liked: false,
    comments: [],
    media: "design",
    reviewState: "verified-sample",
  },
  {
    id: "marco-component",
    author: "Marco Lim",
    handle: "@marco.learns",
    createdAt: "2 days ago",
    category: "Coding",
    title: "Shipped my first reusable component",
    text: "It is a small component, but documenting the states before writing the code helped me avoid a lot of unnecessary conditionals.",
    likes: 36,
    liked: false,
    comments: [],
    media: "video",
    reviewState: "pending",
  },
  {
    id: "jules-habit",
    author: "Jules Tan",
    handle: "@jules.moves",
    createdAt: "3 days ago",
    category: "Learning",
    title: "A tiny habit that helped me keep momentum",
    text: "I write down the next smallest step before closing my laptop. Starting again feels much easier when the first move is already waiting for me.",
    likes: 29,
    liked: false,
    comments: [],
    media: null,
    reviewState: "verified-sample",
  },
];

const suggestedPeople = [
  { id: "ana", name: "Ana Dizon", handle: "@ana.designs", initials: "AD" },
  { id: "marco", name: "Marco Lim", handle: "@marco.learns", initials: "ML" },
  { id: "jules", name: "Jules Tan", handle: "@jules.moves", initials: "JT" },
];

export function HomeFeed() {
  const [posts, setPosts] = useState(initialPosts);
  const [activeCategory, setActiveCategory] = useState("All progress");
  const [search, setSearch] = useState("");
  const [composerText, setComposerText] = useState("");
  const [composerCategory, setComposerCategory] = useState("Education");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [followedPeople, setFollowedPeople] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [composerFile, setComposerFile] = useState<File | null>(null);
  const [account, setAccount] = useState<FeedAccount>(demoAccount);
  const fileInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let mounted = true;
    void (async () => {
      const { data: authData } = await client.auth.getUser();
      const user = authData.user;
      if (!mounted) return;
      if (user) {
        const { data: profile } = await client.from("profiles").select("display_name, username").eq("id", user.id).maybeSingle();
        if (!mounted) return;
        const name = profile?.display_name?.trim() || String(user.user_metadata?.display_name ?? "").trim() || user.email?.split("@")[0] || "Member";
        const handle = profile?.username ? `@${profile.username}` : `@${name.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "")}`;
        setAccount({ id: user.id, name, handle, initials: getInitials(name) });
      }
      let postQuery = client.from("posts").select("id, author_id, title, body, category, status, created_at, attachment_url, attachment_type").order("created_at", { ascending: false });
      postQuery = user
        ? postQuery.or(`status.eq.approved,author_id.eq.${user.id}`)
        : postQuery.eq("status", "approved");
      const { data: postData, error } = await postQuery;
      if (!mounted || error || !postData) return;
      const authorIds = [...new Set(postData.map((post) => post.author_id))];
      const { data: profiles } = await client.from("profiles").select("id, display_name, username").in("id", authorIds);
      const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      const { data: likes } = await client.from("post_likes").select("post_id, member_id");
      const { data: comments } = await client.from("post_comments").select("id, post_id, body, author_id").in("post_id", postData.map((post) => post.id));
      if (!mounted) return;
      const signedMedia = new Map<string, string>();
      await Promise.all(postData.filter((post) => post.attachment_url).map(async (post) => {
        const { data } = await client.storage.from("post-media").createSignedUrl(post.attachment_url!, 3600);
        if (data?.signedUrl) signedMedia.set(post.id, data.signedUrl);
      }));
      setPosts(postData.map((post) => {
        const author = profileMap.get(post.author_id);
        const postComments = (comments ?? []).filter((comment) => comment.post_id === post.id);
        return { id: post.id, authorId: post.author_id, author: author?.display_name || "Member", handle: `@${author?.username || "member"}`, createdAt: new Date(post.created_at).toLocaleDateString(), category: post.category, title: post.title, text: post.body, likes: (likes ?? []).filter((like) => like.post_id === post.id).length, liked: false, comments: postComments.map((comment) => ({ id: comment.id, author: "Member", text: comment.body })), media: null, mediaUrl: signedMedia.get(post.id), mediaType: post.attachment_type, reviewState: post.status === "approved" ? "approved" : "pending" };
      }));
    })();
    return () => { mounted = false; };
  }, []);
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory =
        activeCategory === "All progress" || post.category === activeCategory;
      const matchesSearch =
        !query ||
        `${post.author} ${post.handle} ${post.category} ${post.title} ${post.text}`
          .toLowerCase()
          .includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, posts, search]);

  async function toggleLike(postId: string) {
    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const current = posts.find((post) => post.id === postId);
        if (current?.liked) await supabase.from("post_likes").delete().eq("post_id", postId).eq("member_id", userData.user.id);
        else await supabase.from("post_likes").insert({ post_id: postId, member_id: userData.user.id });
      }
    }
    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              liked: !post.liked,
              likes: post.likes + (post.liked ? -1 : 1),
            }
          : post,
      ),
    );
  }

  function toggleComments(postId: string) {
    setOpenComments((current) =>
      current.includes(postId)
        ? current.filter((id) => id !== postId)
        : [...current, postId],
    );
  }

  async function addComment(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    const text = (commentDrafts[postId] ?? "").trim();
    if (!text) return;

    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { error } = await supabase.from("post_comments").insert({ post_id: postId, author_id: userData.user.id, body: text });
        if (error) { setNotice(error.message); return; }
      }
    }

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [
                ...post.comments,
                { id: `${postId}-${Date.now()}`, author: account.name, text },
              ],
            }
          : post,
      ),
    );
    setCommentDrafts((current) => ({ ...current, [postId]: "" }));
  }

  async function deletePost(post: FeedPost) {
    if (!account.id || post.authorId !== account.id) return;
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from("posts").delete().eq("id", post.id).eq("author_id", account.id);
      if (error) { setNotice(error.message); return; }
    }
    setPosts((current) => current.filter((item) => item.id !== post.id));
    setNotice("Post deleted.");
  }

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = composerText.trim();
    if (!text) return;

    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        let attachmentUrl: string | null = null;
        let attachmentType: "image" | "video" | null = null;
        if (composerFile) {
          const extension = composerFile.name.split(".").pop()?.toLowerCase() || "file";
          const path = `${userData.user.id}/${crypto.randomUUID()}.${extension}`;
          const upload = await supabase.storage.from("post-media").upload(path, composerFile, { contentType: composerFile.type, upsert: false });
          if (upload.error) { setNotice(upload.error.message); return; }
          attachmentUrl = path;
          attachmentType = composerFile.type.startsWith("video/") ? "video" : "image";
        }
        const { error } = await supabase.from("posts").insert({ author_id: userData.user.id, title: `${composerCategory} progress`, body: text, category: composerCategory, status: "pending", attachment_url: attachmentUrl, attachment_type: attachmentType });
        if (error) { setNotice(error.message); return; }
        setComposerText("");
        setComposerFile(null);
        setNotice("Post submitted for review. It will appear after approval.");
        return;
      }
    }

    const post: FeedPost = {
      id: `local-${Date.now()}`,
      author: account.name,
      authorId: account.id ?? undefined,
      handle: account.handle,
      createdAt: "Just now",
      category: composerCategory,
      title: `${composerCategory} progress`,
      text,
      likes: 0,
      liked: false,
      comments: [],
      media: null,
      reviewState: "pending",
    };

    setPosts((current) => [post, ...current]);
    setComposerText("");
    setComposerFile(null);
    setActiveCategory("All progress");
    setSearch("");
    setNotice("Added to this demo feed. It is pending review.");
  }

  async function sharePost(postId: string) {
    const url = new URL(window.location.href);
    url.hash = `post-${postId}`;
    try {
      await navigator.clipboard.writeText(url.toString());
      setNotice("Post link copied to clipboard.");
    } catch {
      setNotice("Could not copy the link. You can copy it from the address bar.");
    }
  }

  function toggleFollow(personId: string) {
    setFollowedPeople((current) =>
      current.includes(personId)
        ? current.filter((id) => id !== personId)
        : [...current, personId],
    );
  }

  return (
    <AppShell
      activePage="home"
      onSearchChange={setSearch}
      rightRail={
        <CommunityRail
          followedPeople={followedPeople}
          onCategorySelect={(category) => {
            setActiveCategory(category);
            setSearch("");
          }}
          onFollow={toggleFollow}
        />
      }
      searchValue={search}
    >
          <div className="feed-heading">
            <div>
              <p className="eyebrow">YOUR COMMUNITY · TODAY</p>
              <h1>Your progress feed</h1>
              <p>Small wins, honest lessons, and people moving forward.</p>
            </div>
            <button
              className="feed-heading__filter"
              onClick={() => setActiveCategory("All progress")}
              type="button"
            >
              <span>For you</span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>
          </div>

          <section className="composer" id="compose" aria-label="Create a post">
            <div className="composer__prompt">
              <Avatar initials={account.initials} name={account.name} />
              <div>
                <strong>What did you work on today?</strong>
                <span>Share a step, a lesson, or a small win.</span>
              </div>
            </div>
            <form onSubmit={createPost}>
              <label className="sr-only" htmlFor="post-content">Your progress update</label>
              <textarea
                id="post-content"
                maxLength={1000}
                onChange={(event) => setComposerText(event.target.value)}
                placeholder="Today I made progress on..."
                value={composerText}
              />
              <div className="composer__actions">
                <div className="composer__options">
                  <label className="composer-category">
                    <span className="sr-only">Progress category</span>
                    <select
                      onChange={(event) => setComposerCategory(event.target.value)}
                      value={composerCategory}
                    >
                      {categories.slice(1).map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} aria-hidden="true" />
                  </label>
                  <input
                    accept="image/*,video/*"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      if (!file) return;
                      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) { setNotice("Choose an image or video file."); return; }
                      if (file.size > 50 * 1024 * 1024) { setNotice("Media must be 50 MB or smaller."); return; }
                      setComposerFile(file);
                      setNotice("");
                    }}
                    ref={fileInputRef}
                    type="file"
                  />
                  <button
                    className="composer-media"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach an image or video"
                    type="button"
                  >
                    <ImagePlus size={20} aria-hidden="true" />
                    <span>{composerFile ? composerFile.name : "Photo/video"}</span>
                  </button>
                </div>
                <button
                  className="button button--primary button--sm composer-submit"
                  disabled={!composerText.trim()}
                  type="submit"
                >
                  Share progress
                  <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </div>
            </form>
            <p className="composer__note">
              New posts are submitted as pending and become visible after moderator approval. Media limit: 50 MB.
            </p>
          </section>

          {notice ? (
            <p className="feed-notice" role="status">
              <Check size={15} aria-hidden="true" />
              {notice}
            </p>
          ) : null}

          <div className="feed-filters" aria-label="Filter feed by progress category">
            {categories.map((category) => (
              <button
                aria-pressed={activeCategory === category}
                className={activeCategory === category ? "feed-filter feed-filter--active" : "feed-filter"}
                key={category}
                onClick={() => setActiveCategory(category)}
                type="button"
              >
                {category}
              </button>
            ))}
          </div>

          <div className="feed-post-list" aria-live="polite">
            {filteredPosts.map((post) => {
              const isCommentsOpen = openComments.includes(post.id);
              return (
                <article className="feed-post" id={`post-${post.id}`} key={post.id}>
                  <header className="feed-post__header">
                    <Avatar
                      initials={post.author.split(" ").map((part) => part[0]).join("")}
                      name={post.author}
                    />
                    <div className="feed-post__identity">
                      <strong>{post.author}</strong>
                      <span>{post.handle} · {post.createdAt}</span>
                    </div>
                    <Badge variant={post.category === "Fitness" ? "success" : "info"}>
                      {post.category}
                    </Badge>
                    {account.id && post.authorId === account.id ? (
                      <button
                        aria-label={`Delete ${post.title}`}
                        className="post-action feed-post__delete"
                        onClick={() => void deletePost(post)}
                        title="Delete your post"
                        type="button"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    ) : null}
                  </header>

                  <div className="feed-post__content">
                    <h2>{post.title}</h2>
                    <p>{post.text}</p>
                  </div>

                  {post.media === "design" ? (
                    <div className="post-media post-media--design" aria-label="Sample UI design preview">
                      <div className="design-sample">
                        <div className="design-sample__sidebar"><i /><i /><i /></div>
                        <div className="design-sample__canvas">
                          <span />
                          <div><i /><i /></div>
                          <div className="design-sample__tiles"><i /><i /><i /></div>
                        </div>
                      </div>
                      <span className="post-media__caption">Sample design preview · illustrative</span>
                    </div>
                  ) : null}
                  {post.media === "video" ? (
                    <div className="post-media post-media--video" aria-label="Sample video preview">
                      <span className="video-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
                      <span className="video-caption">Example video preview · no video is playing</span>
                    </div>
                  ) : null}
                  {post.mediaUrl && post.mediaType === "image" ? <img className="post-media__uploaded" src={post.mediaUrl} alt="Attached educational media" /> : null}
                  {post.mediaUrl && post.mediaType === "video" ? <video className="post-media__uploaded" controls src={post.mediaUrl} /> : null}

                  <div className="feed-post__review">
                    {post.reviewState === "verified-sample" ? (
                      <>
                        <Badge variant="success" icon={<Check size={13} />}>Verified sample</Badge>
                        <Badge variant="reward" icon={<CircleDollarSign size={13} />}>
                          Simulated +₱{post.media === "video" ? 5 : 1}
                        </Badge>
                        <span className="feed-post__review-note">Example only</span>
                      </>
                    ) : post.reviewState === "approved" ? (
                      <>
                        <Badge variant="success" icon={<Check size={13} />}>Approved</Badge>
                        <span className="feed-post__review-note">Visible to the community</span>
                      </>
                    ) : (
                      <>
                        <Badge variant="info" icon={<Clock3 size={13} />}>Pending review</Badge>
                        <span className="feed-post__review-note">No reward issued</span>
                      </>
                    )}
                  </div>

                  <div className="feed-post__actions">
                    <button
                      aria-label={`${post.liked ? "Unlike" : "Like"} ${post.title}`}
                      aria-pressed={post.liked}
                      className={post.liked ? "post-action post-action--liked" : "post-action"}
                      onClick={() => toggleLike(post.id)}
                      type="button"
                    >
                      <Heart size={17} fill={post.liked ? "currentColor" : "none"} />
                      <span>{post.likes}</span>
                    </button>
                    <button
                      aria-expanded={isCommentsOpen}
                      className="post-action"
                      onClick={() => toggleComments(post.id)}
                      type="button"
                    >
                      <MessageCircle size={17} />
                      <span>{post.comments.length} comments</span>
                    </button>
                    <button
                      className="post-action post-action--share"
                      onClick={() => void sharePost(post.id)}
                      type="button"
                    >
                      <Share2 size={16} />
                      <span>Share</span>
                    </button>
                  </div>

                  {isCommentsOpen ? (
                    <div className="feed-comments">
                      {post.comments.length ? (
                        <ul>
                          {post.comments.map((comment) => (
                            <li key={comment.id}>
                              <Avatar initials={comment.author.slice(0, 2).toUpperCase()} name={comment.author} size="sm" />
                              <p><strong>{comment.author}</strong> {comment.text}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="feed-comments__empty">No comments yet. Be the first to encourage them.</p>
                      )}
                      <form onSubmit={(event) => addComment(event, post.id)}>
                        <label className="sr-only" htmlFor={`comment-${post.id}`}>Write a comment</label>
                        <input
                          id={`comment-${post.id}`}
                          onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))}
                          placeholder="Add an encouraging comment..."
                          value={commentDrafts[post.id] ?? ""}
                        />
                        <button
                          aria-label="Send comment"
                          disabled={!(commentDrafts[post.id] ?? "").trim()}
                          type="submit"
                        >
                          <Send size={16} />
                        </button>
                      </form>
                    </div>
                  ) : null}
                </article>
              );
            })}
            {!filteredPosts.length ? (
              <div className="feed-empty">
                <Search size={20} aria-hidden="true" />
                <strong>No progress found</strong>
                <span>Try another topic or clear your search.</span>
                <button
                  className="landing-text-link"
                  onClick={() => { setSearch(""); setActiveCategory("All progress"); }}
                  type="button"
                >
                  Clear filters
                </button>
              </div>
            ) : null}
          </div>
    </AppShell>
  );
}

function CommunityRail({
  followedPeople,
  onCategorySelect,
  onFollow,
}: {
  followedPeople: string[];
  onCategorySelect: (category: string) => void;
  onFollow: (personId: string) => void;
}) {
  return (
    <>
      <section className="rail-section rail-trending">
        <div className="rail-heading">
          <h2>Growing this week</h2>
          <Sparkles size={16} aria-hidden="true" />
        </div>
        <p className="rail-caption">Explore progress by topic</p>
        {[
          { label: "Design systems", posts: "142 posts", category: "UI/UX" },
          { label: "30-day movement", posts: "86 posts", category: "Fitness" },
          { label: "Learning JavaScript", posts: "64 posts", category: "Coding" },
        ].map((topic) => (
          <button
            className="trend-topic"
            key={topic.label}
            onClick={() => onCategorySelect(topic.category)}
            type="button"
          >
            <span>
              <strong>{topic.label}</strong>
              <small>{topic.posts}</small>
            </span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        ))}
      </section>

      <section className="rail-section rail-people">
        <div className="rail-heading">
          <h2>People to learn with</h2>
          <Users size={16} aria-hidden="true" />
        </div>
        <p className="rail-caption">Find your next source of encouragement</p>
        {suggestedPeople.map((person) => {
          const isFollowing = followedPeople.includes(person.id);
          return (
            <div className="suggested-person" key={person.id}>
              <Avatar initials={person.initials} name={person.name} size="sm" />
              <span className="suggested-person__identity">
                <strong>{person.name}</strong>
                <small>{person.handle}</small>
              </span>
              <button
                aria-label={`${isFollowing ? "Unfollow" : "Follow"} ${person.name}`}
                aria-pressed={isFollowing}
                className={isFollowing ? "follow-button follow-button--active" : "follow-button"}
                onClick={() => onFollow(person.id)}
                type="button"
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
            </div>
          );
        })}
      </section>

      <section className="rail-note">
        <ShieldNote />
        <p>
          Verification is a demo placeholder. AI cannot prove a person&apos;s
          effort on its own; uncertain posts need human review.
        </p>
      </section>
      <div className="rail-footer">
        <span>Community guidelines coming soon</span>
      </div>
    </>
  );
}

function ShieldNote() {
  return (
    <span className="rail-note__icon" aria-hidden="true">
      <Check size={16} />
    </span>
  );
}
