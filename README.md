# Microblog

A lightweight, Twitter/Mastodon-inspired personal microblogging platform.

## Features

- **Minimalist Design**: Clean, single-column feed.
- **Rich Content**: Supports Markdown posts with image support.
- **Interactive**: Users can like posts and share them.
- **Admin Tools**: Integrated composer for easy posting with password protection.
- **RSS Feed**: Automatic RSS feed generation at `/api/rss`.
- **Easy Deployment**: Designed to run on Netlify with Turso (SQLite).

## Tech Stack

- **Frontend**: HTML5, Tailwind CSS, Marked.js (Markdown), DOMPurify.
- **Backend**: Netlify Functions (Node.js).
- **Database**: Turso (libSQL/SQLite).

## Setup & Deployment

1. **Database**: 
   - Create a Turso database and run the `schema.sql` to initialize tables.
   - Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in your Netlify dashboard environment variables.

2. **Configuration**:
   - Edit `index.html` to update the `CONFIG` object with your personal information (name, handle, bio, etc.).
   - Set the `ADMIN_PASSWORD` environment variable in your Netlify dashboard.

3. **Deploy**:
   - Connect this repository to your Netlify account for continuous deployment.
   - Alternatively, use the Netlify CLI: `netlify deploy --prod`.

## API

The backend is one Netlify Function that serves `/api/*`. Responses are JSON unless noted.

- `GET /api/posts?limit=50&offset=0` returns `{ success: true, posts: [...] }`. Each post has `id`, `content_markdown`, `image_url`, `likes_count`, `created_at`, and the author fields.
- `POST /api/posts` creates a post. Send `content_markdown`, optional `image_url`, optional author fields, and `admin_password` in the JSON body. Returns 201 with the new post, or 403 if the password is wrong.
- `DELETE /api/posts` deletes a post. Send `postId` and `admin_password` in the JSON body. It also removes likes for that post.
- `POST /api/like` toggles a like. Send `post_id` and `voter_id`. Returns `{ success: true, liked, likes_count }`.
- `GET /api/rss` returns an RSS 2.0 XML feed of the latest 50 posts.

## License

This project is open source and available at [https://github.com/KorryKatti/microblog](https://github.com/KorryKatti/microblog).
