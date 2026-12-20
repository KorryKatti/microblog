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

## License

This project is open source and available at [https://github.com/KorryKatti/microblog](https://github.com/KorryKatti/microblog).
