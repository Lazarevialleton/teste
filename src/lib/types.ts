export type Visibility = "public" | "private";

export type Profile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  username_changed_at: string | null;
  created_at: string;
};

export type Memory = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  memory_date: string;
  latitude: number;
  longitude: number;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
  author?: Pick<Profile, "id" | "username" | "display_name" | "avatar_url">;
  memory_photos?: MemoryPhoto[];
  likes_count?: number;
  comments_count?: number;
  liked_by_me?: boolean;
  show_likes_count?: boolean;
  comments_enabled?: boolean;
  comment_replies_enabled?: boolean;
};

export type MemoryPhoto = {
  id: string;
  memory_id: string;
  storage_path: string;
  url?: string;
  position: number;
  created_at: string;
};

export type Comment = {
  id: string;
  memory_id: string;
  user_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  updated_at: string;
  author?: Pick<Profile, "id" | "username" | "display_name" | "avatar_url">;
};

export type FriendshipStatus = "pending" | "accepted" | "declined" | "blocked";

export type Friendship = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  requester?: Profile;
  addressee?: Profile;
};

export type FriendGroup = {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
  members?: Profile[];
};
