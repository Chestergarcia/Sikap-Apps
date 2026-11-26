export type AccountStatus = "active" | "warned" | "suspended";
export type PostStatus = "pending" | "approved" | "rejected";
export type NotificationType = "moderation" | "report" | "member" | "security" | "reward";

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  status: AccountStatus;
  created_at: string;
  updated_at: string;
  username?: string | null;
  bio?: string;
  interests?: string[];
};

export type Post = {
  id: string;
  author_id: string;
  title: string;
  body: string;
  category: string;
  status: PostStatus;
  created_at: string;
  updated_at: string;
  attachment_url?: string | null;
  attachment_type?: "image" | "video" | null;
  tags?: string[];
};

export type PostLike = { post_id: string; member_id: string; created_at: string };
export type PostComment = { id: string; post_id: string; author_id: string; body: string; created_at: string; updated_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile> & Pick<Profile, "id" | "display_name">; Update: Partial<Profile> };
      posts: { Row: Post; Insert: Omit<Post, "id" | "created_at" | "updated_at">; Update: Partial<Post> };
      post_likes: { Row: PostLike; Insert: Omit<PostLike, "created_at">; Update: never };
      post_comments: { Row: PostComment; Insert: Omit<PostComment, "id" | "created_at" | "updated_at">; Update: Partial<PostComment> };
      saved_posts: { Row: { post_id: string; member_id: string; created_at: string }; Insert: Omit<{ post_id: string; member_id: string; created_at: string }, "created_at">; Update: never };
      user_roles: { Row: { user_id: string; role: "admin" | "moderator" | "member"; created_at: string }; Insert: never; Update: never };
    };
  };
};
